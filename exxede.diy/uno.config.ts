import { globSync } from 'fast-glob';
import fs from 'node:fs/promises';
import { basename } from 'node:path';
import { defineConfig, presetIcons, presetUno, transformerDirectives } from 'unocss';

const iconPaths = globSync('./icons/*.svg');

const collectionName = 'exxede';

const customIconCollection = iconPaths.reduce(
  (acc, iconPath) => {
    const [iconName] = basename(iconPath).split('.');

    acc[collectionName] ??= {};
    acc[collectionName][iconName] = async () => fs.readFile(iconPath, 'utf8');

    return acc;
  },
  {} as Record<string, Record<string, () => Promise<string>>>,
);

const BASE_COLORS = {
  white: '#FFFFFF',
  gray: {
    50: '#FAFAFA',
    100: '#F5F5F5',
    200: '#E5E5E5',
    300: '#D4D4D4',
    400: '#A3A3A3',
    500: '#737373',
    600: '#525252',
    700: '#404040',
    800: '#262626',
    900: '#171717',
    950: '#0A0A0A',
  },
  accent: {
    50: '#F8F5FF',
    100: '#F0EBFF',
    200: '#E1D6FF',
    300: '#CEBEFF',
    400: '#B69EFF',
    500: '#9C7DFF',
    600: '#8A5FFF',
    700: '#7645E8',
    800: '#6234BB',
    900: '#502D93',
    950: '#2D1959',
  },
  green: {
    50: '#F0FDF4',
    100: '#DCFCE7',
    200: '#BBF7D0',
    300: '#86EFAC',
    400: '#4ADE80',
    500: '#22C55E',
    600: '#16A34A',
    700: '#15803D',
    800: '#166534',
    900: '#14532D',
    950: '#052E16',
  },
  orange: {
    50: '#FFFAEB',
    100: '#FEEFC7',
    200: '#FEDF89',
    300: '#FEC84B',
    400: '#FDB022',
    500: '#F79009',
    600: '#DC6803',
    700: '#B54708',
    800: '#93370D',
    900: '#792E0D',
  },
  red: {
    50: '#FEF2F2',
    100: '#FEE2E2',
    200: '#FECACA',
    300: '#FCA5A5',
    400: '#F87171',
    500: '#EF4444',
    600: '#DC2626',
    700: '#B91C1C',
    800: '#991B1B',
    900: '#7F1D1D',
    950: '#450A0A',
  },
};

const COLOR_PRIMITIVES = {
  ...BASE_COLORS,
  alpha: {
    white: generateAlphaPalette(BASE_COLORS.white),
    gray: generateAlphaPalette(BASE_COLORS.gray[900]),
    red: generateAlphaPalette(BASE_COLORS.red[500]),
    accent: generateAlphaPalette(BASE_COLORS.accent[500]),
  },
};

export default defineConfig({
  safelist: [...Object.keys(customIconCollection[collectionName] || {}).map((x) => `i-exxede:${x}`)],
  shortcuts: {
    'exxede-ease-cubic-bezier': 'ease-[cubic-bezier(0.4,0,0.2,1)]',
    'transition-theme': 'transition-[background-color,border-color,color] duration-150 exxede-ease-cubic-bezier',
    kdb: 'bg-exxede-elements-code-background text-exxede-elements-code-text py-1 px-1.5 rounded-md',
    'max-w-chat': 'max-w-[var(--chat-max-width)]',
  },
  rules: [
    /**
     * This shorthand doesn't exist in Tailwind and we overwrite it to avoid
     * any conflicts with minified CSS classes.
     */
    ['b', {}],
  ],
  theme: {
    spacing: {
      'xs': '0.25rem',
      'sm': '0.5rem',
      'md': '1rem',
      'lg': '1.5rem',
      'xl': '2rem',
      '2xl': '3rem',
    },
    fontSize: {
      'xs': '0.75rem',
      'sm': '0.875rem',
      'base': '1rem',
      'lg': '1.125rem',
      'xl': '1.25rem',
      '2xl': '1.5rem',
      '3xl': '1.875rem',
      '4xl': '2.25rem',
      '5xl': '3rem',
    },
    colors: {
      ...COLOR_PRIMITIVES,
      exxede: {
        elements: {
          borderColor: 'var(--exxede-elements-borderColor)',
          borderColorActive: 'var(--exxede-elements-borderColorActive)',
          background: 'var(--exxede-elements-background)',
          backgroundHover: 'var(--exxede-elements-backgroundHover)',
          backgroundDepth1: 'var(--exxede-elements-bg-depth-1)',
          backgroundDepth2: 'var(--exxede-elements-bg-depth-2)',
          backgroundDepth3: 'var(--exxede-elements-bg-depth-3)',
          backgroundDepth4: 'var(--exxede-elements-bg-depth-4)',
          textPrimary: 'var(--exxede-elements-textPrimary)',
          textSecondary: 'var(--exxede-elements-textSecondary)',
          textTertiary: 'var(--exxede-elements-textTertiary)',
          code: {
            background: 'var(--exxede-elements-code-background)',
            text: 'var(--exxede-elements-code-text)',
          },
          button: {
            primary: {
              background: 'var(--exxede-elements-button-primary-background)',
              backgroundHover: 'var(--exxede-elements-button-primary-backgroundHover)',
              text: 'var(--exxede-elements-button-primary-text)',
            },
            secondary: {
              background: 'var(--exxede-elements-button-secondary-background)',
              backgroundHover: 'var(--exxede-elements-button-secondary-backgroundHover)',
              text: 'var(--exxede-elements-button-secondary-text)',
            },
            danger: {
              background: 'var(--exxede-elements-button-danger-background)',
              backgroundHover: 'var(--exxede-elements-button-danger-backgroundHover)',
              text: 'var(--exxede-elements-button-danger-text)',
            },
          },
          item: {
            contentDefault: 'var(--exxede-elements-item-contentDefault)',
            contentActive: 'var(--exxede-elements-item-contentActive)',
            contentAccent: 'var(--exxede-elements-item-contentAccent)',
            contentDanger: 'var(--exxede-elements-item-contentDanger)',
            backgroundDefault: 'var(--exxede-elements-item-backgroundDefault)',
            backgroundActive: 'var(--exxede-elements-item-backgroundActive)',
            backgroundAccent: 'var(--exxede-elements-item-backgroundAccent)',
            backgroundDanger: 'var(--exxede-elements-item-backgroundDanger)',
          },
          actions: {
            background: 'var(--exxede-elements-actions-background)',
            code: {
              background: 'var(--exxede-elements-actions-code-background)',
            },
          },
          artifacts: {
            background: 'var(--exxede-elements-artifacts-background)',
            backgroundHover: 'var(--exxede-elements-artifacts-backgroundHover)',
            borderColor: 'var(--exxede-elements-artifacts-borderColor)',
            inlineCode: {
              background: 'var(--exxede-elements-artifacts-inlineCode-background)',
              text: 'var(--exxede-elements-artifacts-inlineCode-text)',
            },
          },
          messages: {
            background: 'var(--exxede-elements-messages-background)',
            linkColor: 'var(--exxede-elements-messages-linkColor)',
            code: {
              background: 'var(--exxede-elements-messages-code-background)',
            },
            inlineCode: {
              background: 'var(--exxede-elements-messages-inlineCode-background)',
              text: 'var(--exxede-elements-messages-inlineCode-text)',
            },
          },
          icon: {
            success: 'var(--exxede-elements-icon-success)',
            error: 'var(--exxede-elements-icon-error)',
            primary: 'var(--exxede-elements-icon-primary)',
            secondary: 'var(--exxede-elements-icon-secondary)',
            tertiary: 'var(--exxede-elements-icon-tertiary)',
          },
          preview: {
            addressBar: {
              background: 'var(--exxede-elements-preview-addressBar-background)',
              backgroundHover: 'var(--exxede-elements-preview-addressBar-backgroundHover)',
              backgroundActive: 'var(--exxede-elements-preview-addressBar-backgroundActive)',
              text: 'var(--exxede-elements-preview-addressBar-text)',
              textActive: 'var(--exxede-elements-preview-addressBar-textActive)',
            },
          },
          terminals: {
            background: 'var(--exxede-elements-terminals-background)',
            buttonBackground: 'var(--exxede-elements-terminals-buttonBackground)',
          },
          dividerColor: 'var(--exxede-elements-dividerColor)',
          loader: {
            background: 'var(--exxede-elements-loader-background)',
            progress: 'var(--exxede-elements-loader-progress)',
          },
          prompt: {
            background: 'var(--exxede-elements-prompt-background)',
          },
          sidebar: {
            dropdownShadow: 'var(--exxede-elements-sidebar-dropdownShadow)',
            buttonBackgroundDefault: 'var(--exxede-elements-sidebar-buttonBackgroundDefault)',
            buttonBackgroundHover: 'var(--exxede-elements-sidebar-buttonBackgroundHover)',
            buttonText: 'var(--exxede-elements-sidebar-buttonText)',
          },
          cta: {
            background: 'var(--exxede-elements-cta-background)',
            text: 'var(--exxede-elements-cta-text)',
          },
        },
      },
    },
  },
  transformers: [transformerDirectives()],
  presets: [
    presetUno({
      dark: {
        light: '[data-theme="light"]',
        dark: '[data-theme="dark"]',
      },
    }),
    presetIcons({
      warn: true,
      collections: {
        ...customIconCollection,
      },
      unit: 'em',
    }),
  ],
});

/**
 * Generates an alpha palette for a given hex color.
 *
 * @param hex - The hex color code (without alpha) to generate the palette from.
 * @returns An object where keys are opacity percentages and values are hex colors with alpha.
 *
 * Example:
 *
 * ```
 * {
 *   '1': '#FFFFFF03',
 *   '2': '#FFFFFF05',
 *   '3': '#FFFFFF08',
 * }
 * ```
 */
function generateAlphaPalette(hex: string) {
  return [1, 2, 3, 4, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].reduce(
    (acc, opacity) => {
      const alpha = Math.round((opacity / 100) * 255)
        .toString(16)
        .padStart(2, '0');

      acc[opacity] = `${hex}${alpha}`;

      return acc;
    },
    {} as Record<number, string>,
  );
}
