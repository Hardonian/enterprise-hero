import { Page, Layout, Card, Text, BlockStack } from '@shopify/polaris';

export function DashboardLayout() {
  return (
    <Page title="Enterprise Hero Command Center">
      <Layout>
        <Layout.Section>
          <Card>
            <BlockStack gap="200">
              <Text as="h2" variant="headingMd">
                Multi-Store Enterprise Growth Dashboard
              </Text>
              <Text as="p" variant="bodyMd">
                Unified analytics, campaign orchestration, and AI-powered insights.
              </Text>
            </BlockStack>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
