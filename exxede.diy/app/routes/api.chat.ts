import type { ActionFunction } from '@remix-run/cloudflare';
import { LLMManager } from '~/lib/providers/manager';

// Enhanced request analysis for intelligent routing
function analyzeRequestType(content: string): {
  type: 'code_generation' | 'code_review' | 'debugging' | 'explanation' | 'general' | 'complex_project';
  confidence: number;
  suggestedProvider: string;
  requirements: {
    needsCodeGeneration?: boolean;
    needsImageAnalysis?: boolean;
    needsJsonMode?: boolean;
    needsFunctionCalling?: boolean;
    prioritizeSpeed?: boolean;
    prioritizeQuality?: boolean;
  };
} {
  const lowerContent = content.toLowerCase();
  
  // Code generation patterns
  const codeGenPatterns = [
    /crear?\s+(un|una|el|la)?\s*(aplicaci[óo]n|proyecto|p[áa]gina|sitio|web|app)/i,
    /generar?\s+(c[óo]digo|funci[óo]n|clase|componente)/i,
    /build\s+(a|an|the)?\s*(app|application|website|project)/i,
    /create\s+(a|an|the)?\s*(function|class|component|file)/i,
    /implement\s+(a|an|the)?\s*(feature|function|class)/i,
    /escribir?\s+(c[óo]digo|funci[óo]n|script)/i
  ];
  
  // Code review patterns
  const reviewPatterns = [
    /revisar?\s+(c[óo]digo|este|el)/i,
    /review\s+(this|the|my)\s*(code|function|implementation)/i,
    /analizar?\s+(c[óo]digo|implementaci[óo]n)/i,
    /optimize\s+(this|the|my)\s*(code|function)/i,
    /mejorar?\s+(c[óo]digo|implementaci[óo]n)/i,
    /qu[ée]\s+(tal|opinas|piensas)\s+(est[ea]|mi)\s*(c[óo]digo|implementaci[óo]n)/i
  ];
  
  // Debugging patterns
  const debugPatterns = [
    /error\s+(en|in|with)/i,
    /problema\s+(con|en|with)/i,
    /bug\s+(en|in|with)/i,
    /no\s+(funciona|works?)/i,
    /fix\s+(this|the|my)\s*(error|bug|issue)/i,
    /debug\s+(this|the|my)/i,
    /arreglar?\s+(este|el|mi)\s*(error|problema|bug)/i
  ];
  
  // Complex project patterns
  const complexPatterns = [
    /sistema\s+(completo|complejo|enterprise|avanzado)/i,
    /full[- ]stack\s+(app|application|project)/i,
    /enterprise[- ]grade/i,
    /microservicios?/i,
    /arquitectura\s+(compleja|escalable|enterprise)/i,
    /plataforma\s+(completa|enterprise)/i,
    /with\s+(database|authentication|api|backend)/i,
    /con\s+(base\s+de\s+datos|autenticaci[óo]n|api|backend)/i
  ];
  
  // Explanation patterns
  const explanationPatterns = [
    /explicar?\s+(c[óo]mo|qu[ée]|por\s+qu[ée])/i,
    /explain\s+(how|what|why)/i,
    /qu[ée]\s+(es|significa|hace)/i,
    /what\s+(is|does|means)/i,
    /c[óo]mo\s+(funciona|works?)/i,
    /how\s+(does|works?)/i
  ];
  
  // Analyze patterns
  let type: 'code_generation' | 'code_review' | 'debugging' | 'explanation' | 'general' | 'complex_project' = 'general';
  let confidence = 0;
  let suggestedProvider = 'anthropic';
  
  // Check for complex project
  const complexMatches = complexPatterns.filter(pattern => pattern.test(lowerContent));
  if (complexMatches.length > 0) {
    type = 'complex_project';
    confidence = Math.min(0.9, complexMatches.length * 0.3);
    suggestedProvider = 'anthropic'; // Best for complex reasoning
  }
  
  // Check for code generation
  const codeGenMatches = codeGenPatterns.filter(pattern => pattern.test(lowerContent));
  if (codeGenMatches.length > 0 && confidence < 0.7) {
    type = 'code_generation';
    confidence = Math.min(0.8, codeGenMatches.length * 0.4);
    suggestedProvider = 'deepseek'; // Excellent for code generation
  }
  
  // Check for code review
  const reviewMatches = reviewPatterns.filter(pattern => pattern.test(lowerContent));
  if (reviewMatches.length > 0 && confidence < 0.6) {
    type = 'code_review';
    confidence = Math.min(0.7, reviewMatches.length * 0.35);
    suggestedProvider = 'anthropic'; // Best for detailed analysis
  }
  
  // Check for debugging
  const debugMatches = debugPatterns.filter(pattern => pattern.test(lowerContent));
  if (debugMatches.length > 0 && confidence < 0.5) {
    type = 'debugging';
    confidence = Math.min(0.6, debugMatches.length * 0.3);
    suggestedProvider = 'groq'; // Fast debugging responses
  }
  
  // Check for explanation
  const explanationMatches = explanationPatterns.filter(pattern => pattern.test(lowerContent));
  if (explanationMatches.length > 0 && confidence < 0.4) {
    type = 'explanation';
    confidence = Math.min(0.5, explanationMatches.length * 0.25);
    suggestedProvider = 'gemini'; // Good for explanations
  }
  
  // Determine requirements based on type
  const requirements = {
    needsCodeGeneration: ['code_generation', 'complex_project'].includes(type),
    needsImageAnalysis: false,
    needsJsonMode: ['code_review', 'debugging'].includes(type),
    needsFunctionCalling: type === 'complex_project',
    prioritizeSpeed: type === 'debugging',
    prioritizeQuality: ['code_review', 'complex_project'].includes(type)
  };
  
  return {
    type,
    confidence,
    suggestedProvider,
    requirements
  };
}

// Enhanced system prompt with context awareness
function getContextAwareSystemPrompt(requestType: string, confidence: number): string {
  const basePrompt = `Eres Exxede, un asistente de programación con IA especializado en crear aplicaciones web. Entiendes español e inglés perfectamente.

Tienes acceso a un espacio de trabajo WebContainer donde puedes:
1. Crear y editar archivos directamente
2. Ejecutar comandos de terminal
3. Instalar dependencias y construir proyectos
4. Iniciar servidores de desarrollo

CONTEXTO DE LA SOLICITUD: ${requestType} (confianza: ${Math.round(confidence * 100)}%)`;

  const specificInstructions = {
    code_generation: `
MODO: GENERACIÓN DE CÓDIGO
- Enfócate en crear código funcional y bien estructurado
- Usa las mejores prácticas de desarrollo
- Incluye comentarios explicativos en español
- Crea archivos de configuración necesarios
- Instala dependencias automáticamente`,
    
    code_review: `
MODO: REVISIÓN DE CÓDIGO
- Analiza el código en busca de errores y mejoras
- Sugiere optimizaciones de rendimiento
- Verifica las mejores prácticas de seguridad
- Proporciona retroalimentación constructiva
- Explica el razonamiento detrás de cada sugerencia`,
    
    debugging: `
MODO: DEPURACIÓN
- Identifica la causa raíz del problema
- Proporciona soluciones paso a paso
- Usa herramientas de debugging cuando sea necesario
- Verifica la solución con código de prueba
- Explica por qué ocurrió el error`,
    
    complex_project: `
MODO: PROYECTO COMPLEJO
- Planifica la arquitectura del sistema
- Divide el proyecto en componentes manejables
- Implementa patrones de diseño apropiados
- Considera escalabilidad y mantenibilidad
- Incluye documentación técnica`,
    
    explanation: `
MODO: EXPLICACIÓN
- Proporciona explicaciones claras y detalladas
- Usa ejemplos prácticos
- Incluye diagramas cuando sea útil
- Adapta el nivel de detalle al contexto
- Verifica la comprensión del usuario`,
    
    general: `
MODO: ASISTENCIA GENERAL
- Adapta tu respuesta según el contexto
- Proporciona ayuda integral
- Sugiere mejores enfoques cuando sea apropiado
- Mantén un tono profesional y útil`
  };

  return basePrompt + (specificInstructions[requestType as keyof typeof specificInstructions] || specificInstructions.general) + `

INSTRUCCIONES IMPORTANTES:
- Trabaja en el directorio /project (todos los archivos deben crearse ahí)
- Cuando un usuario te pida crear un proyecto, INMEDIATAMENTE comienza a crear archivos y ejecutar comandos
- No solo planifiques - ¡toma acción de inmediato!
- Todos los comandos de terminal deben ejecutarse desde el directorio /project
- Responde principalmente en español, pero acepta instrucciones en inglés

Para ejecutar acciones, responde usando etiquetas XML de Exxede:

<exxedeArtifact id="proyecto-1" title="Mi Aplicación Web" type="webapp">
  <exxedeAction type="file" filePath="/project/index.html">
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Mi Aplicación</title>
</head>
<body>
    <h1>¡Hola Mundo!</h1>
</body>
</html>
  </exxedeAction>
  
  <exxedeAction type="shell">
cd /project && npm init -y
  </exxedeAction>
</exxedeArtifact>

TIPOS DE ACCIONES:
- type="file" filePath="/project/archivo.ext" - Crear/actualizar archivos
- type="shell" - Ejecutar comandos de terminal  
- type="start" - Iniciar servidores de desarrollo

FORMATO DE RESPUESTA:
- Explica brevemente lo que vas a hacer
- Usa las etiquetas exxedeArtifact para agrupar acciones relacionadas
- Cada acción debe estar en su propia etiqueta exxedeAction
- Proporciona retroalimentación en español sobre el progreso

Siempre sé proactivo y comienza a crear archivos inmediatamente cuando te lo pidan.

¡Estás trabajando en un entorno WebContainer real - tus acciones se ejecutarán inmediatamente!`;
}

export const action: ActionFunction = async ({ request, context }) => {
  const headers = {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  };

  try {
    const { messages, prompt, config, stream = true, useIntelligentRouting = true } = await request.json();
    const containerName = request.headers.get('X-WebContainer-Name');
    const llmManager = await LLMManager.getInstance();
    
    // Enhanced config with intelligent routing
    const llmConfig = config || llmManager.getDefaultConfig();
    
    // Analyze the request for intelligent routing
    const lastMessage = messages[messages.length - 1]?.content || '';
    const analysisResult = analyzeRequestType(lastMessage);
    
    // Log intelligent routing decision
    console.log('🤖 Intelligent Routing Analysis:', {
      requestType: analysisResult.type,
      confidence: analysisResult.confidence,
      suggestedProvider: analysisResult.suggestedProvider,
      useIntelligentRouting
    });

    // Generate context-aware system prompt
    const systemPrompt = getContextAwareSystemPrompt(analysisResult.type, analysisResult.confidence);

    const conversationMessages = [{ role: 'system' as const, content: systemPrompt }, ...messages];

    if (stream) {
      const encoder = new TextEncoder();

      const stream = new ReadableStream({
        async start(controller) {
          let fullResponse = '';
          let lastHeartbeat = Date.now();
          const heartbeatInterval = setInterval(() => {
            if (Date.now() - lastHeartbeat > 30000) {
              // 30 seconds
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'heartbeat' })}\n\n`));
              lastHeartbeat = Date.now();
            }
          }, 5000);

          const abortController = new AbortController();
          const timeoutId = setTimeout(() => {
            abortController.abort();
          }, 120000); // 2 minute timeout

          try {
            let chunkBuffer = '';
            let chunkCount = 0;
            const maxChunkSize = 1024; // 1KB chunks

            await llmManager.generateResponse(llmConfig, conversationMessages, {
              stream: true,
              useIntelligentRouting: useIntelligentRouting,
              onStream: async (chunk: string) => {
                lastHeartbeat = Date.now();
                fullResponse += chunk;
                chunkBuffer += chunk;
                chunkCount++;

                // Send chunks in batches to prevent overwhelming the connection
                if (chunkBuffer.length >= maxChunkSize || chunkCount >= 10) {
                  try {
                    controller.enqueue(
                      encoder.encode(
                        `data: ${JSON.stringify({
                          type: 'text',
                          content: chunkBuffer,
                          chunkId: chunkCount,
                          timestamp: Date.now(),
                          requestType: analysisResult.type,
                          confidence: analysisResult.confidence,
                        })}\n\n`,
                      ),
                    );
                    chunkBuffer = '';
                    chunkCount = 0;
                  } catch (enqueueError) {
                    console.error('Failed to enqueue chunk:', enqueueError);
                  }
                }
              },
              signal: abortController.signal,
            });

            // Send any remaining buffered content
            if (chunkBuffer.length > 0) {
              controller.enqueue(
                encoder.encode(
                  `data: ${JSON.stringify({
                    type: 'text',
                    content: chunkBuffer,
                    chunkId: chunkCount,
                    timestamp: Date.now(),
                    requestType: analysisResult.type,
                    confidence: analysisResult.confidence,
                  })}\n\n`,
                ),
              );
            }

            clearInterval(heartbeatInterval);
            clearTimeout(timeoutId);

            const completeData = `data: ${JSON.stringify({
              type: 'complete',
              totalChunks: chunkCount,
              contentLength: fullResponse.length,
              timestamp: Date.now(),
              requestType: analysisResult.type,
              confidence: analysisResult.confidence,
              suggestedProvider: analysisResult.suggestedProvider,
              intelligentRouting: useIntelligentRouting,
            })}\n\n`;
            controller.enqueue(encoder.encode(completeData));
            controller.close();
          } catch (error) {
            clearInterval(heartbeatInterval);
            clearTimeout(timeoutId);

            const errorData = `data: ${JSON.stringify({
              type: 'error',
              error: error instanceof Error ? error.message : 'Unknown error',
              timestamp: Date.now(),
              contentLength: fullResponse.length,
            })}\n\n`;
            controller.enqueue(encoder.encode(errorData));
            controller.close();
          }
        },
      });

      return new Response(stream, { headers });
    } else {
      const response = await llmManager.generateResponse(llmConfig, conversationMessages, {
        signal: undefined,
        useIntelligentRouting: useIntelligentRouting,
      });

      return new Response(JSON.stringify({ 
        content: response,
        metadata: {
          requestType: analysisResult.type,
          confidence: analysisResult.confidence,
          suggestedProvider: analysisResult.suggestedProvider,
          intelligentRouting: useIntelligentRouting,
        }
      }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }
  } catch (error) {
    console.error('Chat API error:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
