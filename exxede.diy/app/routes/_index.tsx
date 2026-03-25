import { json, type MetaFunction } from '@remix-run/cloudflare';
import { ClientOnly } from 'remix-utils/client-only';
import { BaseChat } from '~/components/chat/BaseChat';

export const meta: MetaFunction = () => {
  return [
    { title: 'Exxede - Crea Lo que Quieras' },
    { name: 'description', content: 'Plataforma de Desarrollo Web con IA para Hispanoamérica' },
  ];
};

export const loader = () => json({});

export default function Index() {
  return (
    <div className="h-screen w-screen bg-white dark:bg-gray-900">
      <ClientOnly
        fallback={
          <div
            className="h-screen w-screen flex items-center justify-center"
            style={{
              background:
                'linear-gradient(180deg, var(--aurora-sky-top, #0a0a1a) 0%, var(--aurora-sky-middle, #1a1a2e) 50%, var(--aurora-sky-bottom, #16213e) 100%)',
            }}
          >
            <div className="text-center">
              <div className="w-12 h-12 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-white text-lg">Cargando Exxede...</p>
            </div>
          </div>
        }
      >
        {() => <BaseChat />}
      </ClientOnly>
    </div>
  );
}
