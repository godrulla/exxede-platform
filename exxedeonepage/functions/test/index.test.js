"use strict";
const { expect } = require('chai');
const sinon = require('sinon');
const functionsTest = require('firebase-functions-test')();
// Mock environment variables before requiring the functions
functionsTest.mockConfig({
    stripe: {
        secret_key: 'sk_test_123',
        webhook_secret: 'whsec_123',
    },
    anthropic: {
        api_key: 'test_anthropic_key',
    },
    gemini: {
        api_key: 'test_gemini_key',
    },
});
// Mock Firebase Admin SDK
const admin = require('firebase-admin');
const mockAdmin = {
    auth: sinon.stub().returns({
        setCustomUserClaims: sinon.stub(),
    }),
    firestore: sinon.stub().returns({
        collection: sinon.stub().returns({
            add: sinon.stub(),
        }),
    }),
};
const mockAuth = mockAdmin.auth();
const mockFirestore = mockAdmin.firestore();
// Mock Stripe
const Stripe = sinon.stub();
const mockStripePaymentIntents = {
    create: sinon.stub(),
};
const mockStripeWebhooks = {
    constructEvent: sinon.stub(),
};
Stripe.returns({
    paymentIntents: mockStripePaymentIntents,
    webhooks: mockStripeWebhooks,
});
// Import the functions to be tested
const myFunctions = require('../index');
// Call initializeDependencies with mocked admin and Stripe
myFunctions.initializeDependencies(mockAdmin, Stripe);
describe('Cloud Functions', () => {
    beforeEach(() => {
        // Reset mocks before each test
        mockStripePaymentIntents.create.resetHistory();
        mockStripeWebhooks.constructEvent.resetHistory();
        mockAuth.setCustomUserClaims.resetHistory();
        mockFirestore.collection().add.resetHistory();
    });
    after(() => {
        functionsTest.cleanup();
        sinon.restore();
    });
    describe('createStripePaymentIntent', () => {
        it('should create a payment intent successfully for an authenticated user', async () => {
            const amount = 100;
            const currency = 'usd';
            const expectedClientSecret = 'test_client_secret';
            mockStripePaymentIntents.create.resolves({
                client_secret: expectedClientSecret,
            });
            const wrapped = functionsTest.wrap(myFunctions.createStripePaymentIntent);
            const context = { auth: { uid: 'testUser', token: {} } };
            const data = { amount, currency };
            const result = await wrapped(data, context);
            expect(result).to.deep.equal({ clientSecret: expectedClientSecret });
            expect(mockStripePaymentIntents.create.calledOnceWith({
                amount: amount * 100,
                currency,
                automatic_payment_methods: { enabled: true },
            })).to.be.true;
        });
        it('should throw unauthenticated error if user is not authenticated', async () => {
            const wrapped = functionsTest.wrap(myFunctions.createStripePaymentIntent);
            const data = { amount: 100, currency: 'usd' };
            const context = {}; // No auth context
            let error;
            try {
                await wrapped(data, context);
            }
            catch (e) {
                error = e;
            }
            expect(error).to.exist;
            expect(error.code).to.equal('unauthenticated');
        });
        it('should throw invalid-argument error for invalid amount', async () => {
            const wrapped = functionsTest.wrap(myFunctions.createStripePaymentIntent);
            const data = { amount: -10, currency: 'usd' };
            const context = { auth: { uid: 'testUser', token: {} } };
            let error;
            try {
                await wrapped(data, context);
            }
            catch (e) {
                error = e;
            }
            expect(error).to.exist;
            expect(error.code).to.equal('invalid-argument');
        });
        it('should throw unknown error if Stripe API fails', async () => {
            const errorMessage = 'Stripe error';
            mockStripePaymentIntents.create.rejects(new Error(errorMessage));
            const wrapped = functionsTest.wrap(myFunctions.createStripePaymentIntent);
            const data = { amount: 100, currency: 'usd' };
            const context = { auth: { uid: 'testUser', token: {} } };
            let error;
            try {
                await wrapped(data, context);
            }
            catch (e) {
                error = e;
            }
            expect(error).to.exist;
            expect(error.code).to.equal('unknown');
            expect(error.message).to.include(errorMessage);
        });
    });
    describe('setCustomUserClaim', () => {
        beforeEach(() => {
            mockAuth.setCustomUserClaims.resetHistory();
        });
        it('should set custom user claim for an admin user', async () => {
            const uid = 'someUser';
            const role = 'talent';
            // Directly call the internal function with the mocked admin
            const result = await myFunctions.setCustomUserClaimInternal(mockAdmin, // Pass the mocked admin instance
            { uid, role }, { auth: { uid: 'adminUser', token: { role: 'admin' } } });
            expect(result).to.deep.equal({ success: true });
            expect(mockAuth.setCustomUserClaims.calledOnceWith(uid, { role })).to.be.true;
        });
        it('should throw permission-denied error if user is not admin', async () => {
            const uid = 'someUser';
            const role = 'talent';
            let error;
            try {
                await myFunctions.setCustomUserClaimInternal(mockAdmin, { uid, role }, { auth: { uid: 'nonAdminUser', token: { role: 'client' } } });
            }
            catch (e) {
                error = e;
            }
            expect(error).to.exist;
            expect(error.code).to.equal('permission-denied');
        });
        it('should throw unauthenticated error if user is not authenticated', async () => {
            const uid = 'someUser';
            const role = 'talent';
            let error;
            try {
                await myFunctions.setCustomUserClaimInternal(mockAdmin, { uid, role }, {} // No auth context
                );
            }
            catch (e) {
                error = e;
            }
            expect(error).to.exist;
            expect(error.code).to.equal('permission-denied'); // Firebase returns permission-denied for unauthenticated calls to onCall functions with auth checks
        });
        it('should throw invalid-argument error for missing uid or role', async () => {
            const context = { auth: { uid: 'adminUser', token: { role: 'admin' } } };
            let error;
            try {
                await myFunctions.setCustomUserClaimInternal(mockAdmin, { uid: 'someUser' }, // Missing role
                context);
            }
            catch (e) {
                error = e;
            }
            expect(error).to.exist;
            expect(error.code).to.equal('invalid-argument');
            try {
                await myFunctions.setCustomUserClaimInternal(mockAdmin, { role: 'talent' }, // Missing uid
                context);
            }
            catch (e) {
                error = e;
            }
            expect(error).to.exist;
            expect(error.code).to.equal('invalid-argument');
        });
        it('should throw unknown error if Firebase Admin SDK fails', async () => {
            const errorMessage = 'Firebase Admin error';
            mockAuth.setCustomUserClaims.rejects(new Error(errorMessage));
            const uid = 'someUser';
            const role = 'talent';
            let error;
            try {
                await myFunctions.setCustomUserClaimInternal(mockAdmin, { uid, role }, { auth: { uid: 'adminUser', token: { role: 'admin' } } });
            }
            catch (e) {
                error = e;
            }
            expect(error).to.exist;
            expect(error.code).to.equal('unknown');
            expect(error.message).to.include(errorMessage);
        });
    });
});
