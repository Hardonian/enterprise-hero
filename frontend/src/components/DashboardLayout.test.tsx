import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { AppProvider } from '@shopify/polaris';
import enTranslations from '@shopify/polaris/locales/en.json';
import { DashboardLayout } from './DashboardLayout';

describe('DashboardLayout', () => {
  it('renders the command center heading and summary', () => {
    const html = renderToStaticMarkup(
      <AppProvider i18n={enTranslations}>
        <DashboardLayout />
      </AppProvider>
    );
    expect(html).toContain('Enterprise Hero Command Center');
    expect(html).toContain('Multi-Store Enterprise Growth Dashboard');
  });
});
