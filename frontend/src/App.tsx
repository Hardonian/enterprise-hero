import React from 'react';
import { AppProvider } from '@shopify/polaris';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from 'react-query';
import { ApolloClient, InMemoryCache, ApolloProvider } from '@apollo/client';

import { DashboardLayout } from '@/components/DashboardLayout';
import enTranslations from '@shopify/polaris/locales/en.json';

// Apollo Client setup
const client = new ApolloClient({
  uri: '/graphql',
  cache: new InMemoryCache(),
});

// React Query client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function App() {
  return (
    <ApolloProvider client={client}>
      <QueryClientProvider client={queryClient}>
        <AppProvider i18n={enTranslations}>
          <Router>
            <Routes>
              <Route path="/*" element={<DashboardLayout />} />
            </Routes>
          </Router>
        </AppProvider>
      </QueryClientProvider>
    </ApolloProvider>
  );
}

export default App;
