// Load environment variables from .env file
try {
  require('dotenv').config();
} catch (error) {
  console.error('Error loading .env file:', error);
}

const functions = require("firebase-functions");
const {GoogleGenerativeAI} = require("@google/generative-ai");
const {Anthropic} = require("@anthropic-ai/sdk");
const admin = require("firebase-admin");
const cors = require("cors")({
  origin: [
    "https://exxede-28e8f.web.app",
    "https://exxede-28e8f.firebaseapp.com",
    "https://www.exxede.com",
    "http://localhost:3000" // Allow local development
  ],
  methods: ["POST"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-CSRF-Token",
  ],
  maxAge: 3600,
});

let stripeInstance;

/**
 * Initializes Firebase Admin SDK and Stripe instance.
 * This function is called once when the Firebase Function is deployed or tested.
 * @param {object} adminSdk - The Firebase Admin SDK instance.
 * @param {object} stripeLib - The Stripe library.
 */
const initializeDependencies = (adminSdk, stripeLib) => {
  stripeInstance = new stripeLib(process.env.STRIPE_SECRET_KEY, {
    apiVersion: '2024-06-20',
  });
};

exports.initializeDependencies = initializeDependencies;

/**
 * Helper function for structured logging.
 * @param {string} level - Log level (info, warn, error, debug).
 * @param {string} message - Human-readable log message.
 * @param {Object} [data={}] - Additional structured data to log.
 */
const log = (level, message, data = {}) => {
  const logEntry = {
    severity: level.toUpperCase(),
    message: message,
    timestamp: new Date().toISOString(),
    ...data,
  };
  console.log(JSON.stringify(logEntry));
};

// ... (rest of your existing code)

exports.createStripePaymentIntent = functions.https.onCall(async (data, context) => {
    // Check if the user is authenticated
    if (!context.auth) {
      log("warn", "createStripePaymentIntent called by unauthenticated user");
      throw new functions.https.HttpsError(
        'unauthenticated',
        'The function must be called while authenticated.'
      );
    }

    const { amount, currency = 'usd' } = data;

    if (!amount || typeof amount !== 'number' || amount <= 0) {
      log("warn", "Invalid amount for createStripePaymentIntent", { amount, currency, userId: context.auth.uid });
      throw new functions.https.HttpsError(
        'invalid-argument',
        'Amount must be a positive number.'
      );
    }

    try {
      const paymentIntent = await stripeInstance.paymentIntents.create({
        amount: amount * 100, // Stripe requires amount in cents
        currency: currency,
        automatic_payment_methods: {
          enabled: true,
        },
      });
      log("info", "Payment intent created successfully", { paymentIntentId: paymentIntent.id, amount, currency, userId: context.auth.uid });
      return { clientSecret: paymentIntent.client_secret };
    } catch (error) {
      log("error", "Error creating payment intent", { error: error.message, stack: error.stack, amount, currency, userId: context.auth?.uid });
      throw new functions.https.HttpsError(
        'unknown',
        error.message || 'Failed to create payment intent.'
      );
    }
  });

exports.stripeWebhook = functions.https.onRequest(async (req, res) => {
    const sig = req.headers['stripe-signature'];
    let event;

    try {
      event = stripeInstance.webhooks.constructEvent(req.rawBody, sig, process.env.STRIPE_WEBHOOK_SECRET);
      log("info", "Stripe webhook received and verified", { eventType: event.type, eventId: event.id });
    } catch (err) {
      log("error", "Stripe Webhook Error", { error: err.message, signature: sig, rawBody: req.rawBody.toString() });
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    // Handle the event
    switch (event.type) {
      case 'payment_intent.succeeded':
        const paymentIntent = event.data.object;
        log("info", "PaymentIntent succeeded", { paymentIntentId: paymentIntent.id, amount: paymentIntent.amount, currency: paymentIntent.currency });
        // Then define and call a function to handle the event payment_intent.succeeded
        break;
      case 'payment_method.attached':
        const paymentMethod = event.data.object;
        log("info", "PaymentMethod attached", { paymentMethodId: paymentMethod.id, customerId: paymentMethod.customer });
        // Then define and call a function to handle the event payment_method.attached
        break;
      // ... handle other event types
      default:
        log("info", `Unhandled Stripe event type`, { eventType: event.type, eventId: event.id });
    }

    // Return a 200 response to acknowledge receipt of the event
    res.json({ received: true });
  });

// ... (rest of your existing code)

const validateRequest = (req, res, next) => {
  const errors = [];

  // Validate CSRF token
  const csrfToken = req.headers["x-csrf-token"];
  if (!csrfToken) {
    errors.push("Missing CSRF token");
  }

  // Validate content type
  const contentType = req.headers["content-type"];
  if (contentType !== "application/json") {
    errors.push("Content-Type must be application/json");
  }

  // Validate message
  const messageExists = req.body && req.body.message;
  const hasMessage = messageExists && req.body.message.trim();
  if (!hasMessage) {
    errors.push("Message is required");
  }

  // Validate history format if present
  const history = req.body && req.body.history;
  const isArray = Array.isArray(history);
  const hasHistory = history !== undefined;
  if (hasHistory && !isArray) {
    errors.push("History must be an array");
  }

  if (errors.length > 0) {
    res.status(400).json({errors});
    return;
  }

  next();
};

/**
 * Rate limiting middleware with IP-based tracking
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 */
const rateLimit = async (req, res, next) => {
  try {
    // Simple in-memory rate limiting
    const now = Date.now();
    const forwardedFor = req.headers["x-forwarded-for"];
    const clientKey = req.ip || forwardedFor || "unknown";
    if (!global.rateLimits) {
      global.rateLimits = new Map();
    }
    const limit = global.rateLimits.get(clientKey) || {
      count: 0, timestamp: now,
    };
    // Reset if window has passed
    if (now - limit.timestamp >= 3600000) {
      limit.count = 0;
      limit.timestamp = now;
    }

    // Check rate (50 requests per hour)
    if (limit.count >= 50) {
      res.status(429).json({
        error: "Rate limit exceeded. Please try again later.",
        retryAfter: 3600,
      });
      return;
    }

    limit.count++;
    global.rateLimits.set(clientKey, limit);
    next();
  } catch (error) {
    if (error.message === "Rate limit exceeded") {
      res.status(429).json({
        error: "Rate limit exceeded. Please try again later.",
        retryAfter: 3600,
      });
    } else if (error.message === "Request too frequent") {
      res.status(429).json({
        error: "Please wait between requests.",
        retryAfter: 1,
      });
    } else {
      log("error", "Rate limiting error", { error: error.message, stack: error.stack });
      next();
    }
  }
};

/**
 * Handles chat requests by processing messages through Claude AI
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
async function handleChatRequest(req, res) {
  try {
    const {message, history = [], provider = "claude"} = req.body;

    let reply;
    if (provider === "gemini") {
      reply = await handleGeminiRequest({
        message,
        history,
        timestamp: req.timestamp,
      });
    } else {
      reply = await handleClaudeRequest({
        message,
        history,
        timestamp: req.timestamp,
      });
    }

    // Log successful interaction
    await admin.firestore().collection("chatLogs").add({
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
      userMessage: message,
      aiReply: reply.reply,
      success: true,
    });
    log("info", "Chat request successful", { userMessage: message, aiReply: reply.reply, provider: provider });

    res.json({
      reply: reply.reply,
      history: reply.history,
      metadata: reply.metadata,
    });
  } catch (error) {
    log("error", "Chat request error", { error: error.message, stack: error.stack, type: error.name, requestBody: req.body });

    // Log error to Firestore
    await admin.firestore().collection("errorLogs").add({
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
      error: error.message,
      stack: error.stack,
      type: error.name,
      function: "handleChatRequest",
    });

    res.status(500).json({
      error: error.message || "An unexpected error occurred",
      code: "INTERNAL_ERROR",
    });
  }
}

/**
 * Handles chat requests through Anthropic's Claude AI
 * @param {Object} requestBody - The request body containing message and history
 * @return {Promise<Object>} The response object with AI reply and metadata
 */
async function handleClaudeRequest(requestBody) {
  const {message, history = []} = requestBody;
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    log("error", "Missing Anthropic API key", { function: "handleClaudeRequest" });
    throw new Error("Missing Anthropic API key");
  }

  // Initialize Anthropic client with specific Claude version
  const anthropic = new Anthropic({
    apiKey: apiKey,
  });

  // Create system prompt
  const systemPrompt = "You are an AI assistant for Exxede Investment Group. " +
    "You specialize in providing information about our marketing strategies, " +
    "real estate portfolio management, and business growth consulting. " +
    "Maintain a professional, knowledgeable tone. " +
    "For complex inquiries, email us at contact@exxede.com.";

  // Format history for Claude
  const formattedMessages = [];
  
  // Add history messages
  for (const msg of history) {
    formattedMessages.push({
      role: msg.role,
      content: msg.content
    });
  }
  
  // Add current message
  formattedMessages.push({
    role: "user",
    content: message
  });

  // Call Claude API
  const response = await anthropic.messages.create({
    model: "claude-2.0", // Using older Claude version
    system: systemPrompt,
    messages: formattedMessages,
    max_tokens: 1024,
    temperature: 0.7
  });

  // Extract and format response
  const replyText = response.content[0].text;

  // Log successful Claude interaction
  await admin.firestore().collection("chatLogs").add({
    timestamp: admin.firestore.FieldValue.serverTimestamp(),
    userMessage: message,
    aiReply: replyText,
    success: true,
    provider: "claude",
    version: "claude-2.0" // Track which version was used
  });

  return {
    reply: replyText,
    history: [
      ...history,
      {role: "user", content: message},
      {role: "assistant", content: replyText},
    ],
    metadata: {
      timestamp: new Date().toISOString(),
      model: "claude-2.0",
      provider: "claude",
      processTime: Date.now() - requestBody.timestamp,
    },
  };
}

/**
 * Handles chat requests through Google's Gemini AI
 * @param {Object} requestBody - The request body containing message and history
 * @return {Promise<Object>} The response object with AI reply and metadata
 */
async function handleGeminiRequest(requestBody) {
  const {message, history = []} = requestBody;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    log("error", "Missing Gemini API key", { function: "handleGeminiRequest" });
    throw new Error("Missing Gemini API key");
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({model: "gemini-pro"});

  // Convert history to chat format
  const chat = model.startChat({
    history: history.map((msg) => ({
      role: msg.role === "assistant" ? "model" : "user",
      parts: msg.content,
    })),
    generationConfig: {
      maxOutputTokens: 1024,
      temperature: 0.7,
    },
  });

  const result = await chat.sendMessage([
    {
      text: [
        "You are an AI assistant for Exxede Investment Group.",
        "You specialize in providing information about",
        "our marketing strategies, real estate portfolio",
        "management, and business growth consulting.",
        "Maintain a professional, knowledgeable tone.",
        "For complex inquiries, email us at",
        "contact@exxede.com.",
        "---",
        message,
      ].join(" "),
    },
  ]);

  const response = result.response;
  const replyText = response.text();

  // Log successful Gemini interaction
  await admin.firestore().collection("chatLogs").add({
    timestamp: admin.firestore.FieldValue.serverTimestamp(),
    userMessage: message,
    aiReply: replyText,
    success: true,
    provider: "gemini",
  });

  return {
    reply: replyText,
    history: [
      ...history,
      {role: "user", content: message},
      {role: "assistant", content: replyText},
    ],
    metadata: {
      timestamp: new Date().toISOString(),
      model: "gemini-pro",
      provider: "gemini",
      processTime: Date.now() - requestBody.timestamp,
    },
  };
}

// Export the cloud function with middleware chain
exports.chat = functions.https.onRequest((req, res) => {
    // Add request timestamp for tracking
    req.timestamp = Date.now();

    // Apply middleware chain
    cors(req, res, () => {
      validateRequest(req, res, () => {
        rateLimit(req, res, () => {
          handleChatRequest(req, res).catch((error) => {
            log("error", "Unhandled error in chat function", { error: error.message, stack: error.stack });
            res.status(500).json({
              error: "An unexpected error occurred",
              code: "SYSTEM_ERROR",
            });
          });
        });
      });
    });
  });

const setCustomUserClaimInternal = async (adminInstance, data, context) => {
  // Check if the user is authenticated and is an admin
  if (!context.auth || context.auth.token.role !== 'admin') {
    throw new functions.https.HttpsError(
      'permission-denied',
      'Only administrators can set custom claims.'
    );
  }

  const { uid, role } = data;

  if (!uid || !role) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'The function must be called with a uid and a role.'
    );
  }

  try {
    await adminInstance.auth().setCustomUserClaims(uid, { role: role });
    log("info", "Custom claim set successfully", { uid, role, adminUid: context.auth.uid });
    return { success: true };
  } catch (error) {
    log("error", "Error setting custom claim", { error: error.message, stack: error.stack, uid, role, adminUid: context.auth.uid });
    throw new functions.https.HttpsError(
      'unknown',
      error.message || 'Failed to set custom claim.'
    );
  }
};

exports.setCustomUserClaim = functions.https.onCall((data, context) => setCustomUserClaimInternal(admin, data, context));
exports.setCustomUserClaimInternal = setCustomUserClaimInternal;
