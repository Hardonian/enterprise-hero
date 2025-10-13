import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

async function seed() {
  const supabase = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_ANON_KEY!
  );

  console.log('🌱 Seeding via Supabase...');
  console.log('📍 URL:', process.env.SUPABASE_URL);

  try {
    const { data: ent, error: entError } = await supabase
      .from('enterprises')
      .insert({
        name: 'Hardonia Demo',
        slug: 'hardonia-demo',
        shopify_plus_plan: 'Plus',
      })
      .select()
      .single();

    if (entError) throw entError;
    console.log('✅ Created enterprise:', ent.id);

    const { error: userError } = await supabase
      .from('users')
      .insert({
        email: 'admin@hardonia.store',
        first_name: 'Admin',
        last_name: 'User',
        role: 'SUPER_ADMIN',
        enterprise_id: ent.id,
      });

    if (userError) throw userError;
    console.log('✅ Created admin user');

    const { error: storeError } = await supabase
      .from('stores')
      .insert({
        enterprise_id: ent.id,
        shop_domain: 'hardonia-demo.myshopify.com',
        access_token: 'test_token',
        is_primary: true,
      });

    if (storeError) throw storeError;
    console.log('✅ Created store');

    console.log('✅ Seed complete');
  } catch (e: any) {
    console.error('❌ Seed failed:', e.message);
    process.exit(1);
  }
}

seed();
