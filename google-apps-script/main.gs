/**
 * Enterprise Hero - Google Apps Script Integration
 * Main orchestration script for multi-store data processing and executive reporting
 * 
 * @version 1.0.0
 * @author Enterprise Hero Team
 */

/**
 * Main entry point for data orchestration
 * Triggered manually or via time-based triggers
 */
function main() {
  try {
    console.log('🚀 Starting Enterprise Hero data orchestration...');
    
    const startTime = new Date();
    const orchestrator = new EnterpriseDataOrchestrator();
    const results = orchestrator.orchestrateData();
    
    const endTime = new Date();
    const duration = (endTime.getTime() - startTime.getTime()) / 1000;
    
    console.log(`✅ Data orchestration completed successfully in ${duration}s`);
    console.log(`📊 Processed ${results.length} stores`);
    
    // Send success notification
    sendSlackNotification(`✅ Enterprise Hero sync completed: ${results.length} stores processed in ${duration}s`);
    
    return results;
  } catch (error) {
    console.error('❌ Error in main orchestration:', error.toString());
    
    // Send error notification
    sendSlackNotification(`❌ Enterprise Hero sync failed: ${error.toString()}`);
    
    throw error;
  }
}

/**
 * Scheduled data synchronization - runs every hour
 * Set up via Google Apps Script triggers
 */
function scheduledDataSync() {
  main();
}

/**
 * Manual trigger for immediate data sync
 */
function manualSync() {
  main();
}

/**
 * Health check function to verify all systems are operational
 */
function healthCheck() {
  const checks = {
    timestamp: new Date(),
    shopifyConnector: false,
    aiService: false,
    database: false,
    notifications: false
  };
  
  try {
    // Test Shopify connector
    const connector = new ShopifyConnector();
    checks.shopifyConnector = connector.testConnection();
    
    // Test AI service
    const aiEngine = new AIInsightsEngine();
    checks.aiService = aiEngine.testConnection();
    
    // Test notification system
    checks.notifications = testSlackNotification();
    
    console.log('🏥 Health check results:', checks);
    return checks;
  } catch (error) {
    console.error('❌ Health check failed:', error.toString());
    return checks;
  }
}

/**
 * Send Slack notification
 */
function sendSlackNotification(message) {
  const webhookUrl = PropertiesService.getScriptProperties().getProperty('SLACK_WEBHOOK_URL');
  if (!webhookUrl) return false;
  
  try {
    UrlFetchApp.fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      payload: JSON.stringify({ text: message })
    });
    return true;
  } catch (error) {
    console.error('Failed to send Slack notification:', error.toString());
    return false;
  }
}

/**
 * Test Slack notification
 */
function testSlackNotification() {
  return sendSlackNotification('🧪 Enterprise Hero health check notification test');
}

/**
 * Set up time-based triggers for automatic execution
 * Run this once to set up the automation
 */
function setupTriggers() {
  // Delete existing triggers
  ScriptApp.getProjectTriggers().forEach(trigger => {
    if (trigger.getHandlerFunction() === 'scheduledDataSync') {
      ScriptApp.deleteTrigger(trigger);
    }
  });
  
  // Create new hourly trigger
  ScriptApp.newTrigger('scheduledDataSync')
    .timeBased()
    .everyHours(1)
    .create();
    
  console.log('✅ Triggers set up successfully');
}
