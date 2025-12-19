// Database Verification Script
// Checks if all required tables exist in Supabase

import { supabase } from './src/config/database.js';

console.log('🔍 Iron Maiden Database Verification');
console.log('====================================\n');

const REQUIRED_TABLES = [
  'ministers',
  'speeches',
  'topics',
  'promises',
  'tags',
  'minister_tags',
  'speech_topics',
  'embeddings'
];

async function verifyDatabase() {
  if (!supabase) {
    console.error('❌ Supabase client not configured. Check your .env file.');
    process.exit(1);
  }

  console.log('Checking Supabase connection...');
  console.log(`URL: ${process.env.SUPABASE_URL}\n`);

  const results = {
    existing: [],
    missing: [],
    errors: []
  };

  for (const tableName of REQUIRED_TABLES) {
    try {
      const { data, error } = await supabase
        .from(tableName)
        .select('*')
        .limit(0);

      if (error) {
        if (error.message.includes('relation') && error.message.includes('does not exist')) {
          results.missing.push(tableName);
          console.log(`❌ ${tableName} - NOT FOUND`);
        } else if (error.message.includes('schema cache')) {
          results.missing.push(tableName);
          console.log(`❌ ${tableName} - NOT FOUND (schema cache miss)`);
        } else {
          results.errors.push({ table: tableName, error: error.message });
          console.log(`⚠️  ${tableName} - ERROR: ${error.message}`);
        }
      } else {
        results.existing.push(tableName);
        console.log(`✅ ${tableName} - OK`);
      }
    } catch (err) {
      results.errors.push({ table: tableName, error: err.message });
      console.log(`⚠️  ${tableName} - ERROR: ${err.message}`);
    }
  }

  console.log('\n' + '='.repeat(50));
  console.log('Summary:');
  console.log('='.repeat(50));
  console.log(`✅ Tables found: ${results.existing.length}/${REQUIRED_TABLES.length}`);
  console.log(`❌ Tables missing: ${results.missing.length}`);
  console.log(`⚠️  Errors: ${results.errors.length}\n`);

  if (results.missing.length > 0) {
    console.log('❌ SETUP INCOMPLETE\n');
    console.log('Missing tables:');
    results.missing.forEach(table => console.log(`  - ${table}`));
    console.log('\n📋 To fix this:');
    console.log('  1. Go to: https://app.supabase.com/project/gzlukorazmbkpflfkral/sql');
    console.log('  2. Copy the contents of: database-schema.sql');
    console.log('  3. Paste into SQL Editor');
    console.log('  4. Click "Run"');
    console.log('  5. Run this script again: node verify-database.js\n');
    process.exit(1);
  }

  if (results.errors.length > 0) {
    console.log('⚠️  SETUP COMPLETED WITH WARNINGS\n');
    console.log('Errors encountered:');
    results.errors.forEach(err => {
      console.log(`  - ${err.table}: ${err.error}`);
    });
    console.log('');
  }

  if (results.existing.length === REQUIRED_TABLES.length && results.errors.length === 0) {
    console.log('🎉 DATABASE SETUP COMPLETE!\n');
    console.log('All tables are present and accessible.');
    console.log('\n✨ Your database is ready to use!\n');
    console.log('Next steps:');
    console.log('  1. Start backend: npm run dev');
    console.log('  2. Visit frontend: http://localhost:5173');
    console.log('  3. Add your first minister!\n');
  }
}

// Run verification
verifyDatabase().catch(error => {
  console.error('\n❌ Verification failed:', error.message);
  process.exit(1);
});
