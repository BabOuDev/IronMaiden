import { supabase } from './src/config/database.js';

console.log('Testing Supabase connection...\n');

if (!supabase) {
  console.error('❌ Supabase client not initialized. Check your .env file.');
  process.exit(1);
}

// Test connection by trying to query the ministers table
async function testConnection() {
  try {
    console.log('Attempting to query ministers table...');
    const { data, error } = await supabase
      .from('ministers')
      .select('*')
      .limit(1);

    if (error) {
      console.error('❌ Database query failed:', error.message);
      console.log('\n💡 This is expected if you haven\'t run the database schema yet.');
      console.log('   Go to Supabase SQL Editor and run the schema from SETUP_COMPLETE.md');
      process.exit(1);
    }

    console.log('✅ Database connection successful!');
    console.log(`   Found ${data ? data.length : 0} ministers in the database.`);

    if (data && data.length > 0) {
      console.log('\nExample data:', data[0]);
    }

  } catch (err) {
    console.error('❌ Connection test failed:', err.message);
    process.exit(1);
  }
}

testConnection();
