import { supabase } from '../supabaseClient';

// Mapping kolom snake_case PostgreSQL <-> camelCase React
export function mapCreatorFromDb(row) {
  return {
    id: row.id,
    authUserId: row.auth_user_id,
    username: row.username,
    fullName: row.full_name,
    tagline: row.tagline || '',
    bio: row.bio || '',
    location: row.location || '',
    availabilityStatus: row.availability_status || 'OPEN',
    availableDate: row.available_date || '',
    niches: row.niches || [],
    platforms: row.platforms || [],
    primaryPlatform: row.primary_platform || 'TikTok',
    primaryFollowers: row.primary_followers || '0',
    igFollowers: row.ig_followers || 0,
    tiktokFollowers: row.tiktok_followers || 0,
    youtubeSubs: row.youtube_subs || 0,
    publicWhatsapp: row.public_whatsapp || '',
    photoUrl: row.photo_url || '',
    fallbackPhotoUrl: row.photo_url || '',
    packages: (row.creator_packages || []).map(p => ({
      id: p.id,
      title: p.title,
      platform: p.platform,
      description: p.description || '',
      minPrice: Number(p.min_price),
      maxPrice: Number(p.max_price),
      deliveryDays: p.delivery_days || 5
    })),
    manualPortfolios: (row.manual_portfolios || []).map(m => ({
      id: m.id,
      brandName: m.brand_name,
      campaignDate: m.campaign_date || '',
      deliverables: m.deliverables || [],
      contentUrl: m.content_url || '',
      publicNote: m.public_note || ''
    }))
  };
}

export function mapDealFromDb(row) {
  return {
    id: row.id,
    creatorId: row.creator_id,
    brandName: row.brand_name,
    campaignTitle: row.campaign_title,
    sourceType: row.source_type || 'DIRECT',
    agencyName: row.agency_name || '',
    amount: Number(row.amount || 0),
    deadlineDate: row.deadline_date || '',
    paymentDueDate: row.payment_due_date || '',
    status: row.status || 'ON_GOING',
    deliverables: row.deliverables || [],
    picName: row.pic_name || '',
    picWhatsapp: row.pic_whatsapp || '',
    isPublicCv: Boolean(row.is_public_cv),
    contentUrl: row.content_url || '',
    publicNote: row.public_note || ''
  };
}

// 1. Ambil semua kreator + paket + portofolio untuk Katalog Publik
export async function fetchPublicCreators() {
  const { data, error } = await supabase
    .from('creators')
    .select('*, creator_packages(*), manual_portfolios(*)')
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data || []).map(mapCreatorFromDb);
}

// 2. Ambil verified deals publik (dari View aman tanpa nominal)
export async function fetchPublicVerifiedDeals() {
  const { data, error } = await supabase
    .from('public_verified_deals')
    .select('*');

  if (error) throw error;
  return (data || []).map(d => ({
    id: d.id,
    creatorId: d.creator_id,
    brandName: d.brand_name,
    deadlineDate: d.deadline_date,
    deliverables: d.deliverables || [],
    contentUrl: d.content_url || '',
    publicNote: d.public_note || '',
    isPublicCv: true
  }));
}

// 3. Login Kreator & ambil semua deal privat miliknya
export async function signInCreator(email, password) {
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email,
    password
  });
  if (authError) throw authError;

  const { data: creatorRow, error: crError } = await supabase
    .from('creators')
    .select('*, creator_packages(*), manual_portfolios(*)')
    .eq('auth_user_id', authData.user.id)
    .single();

  if (crError) throw crError;

  const { data: dealRows, error: dlError } = await supabase
    .from('deals')
    .select('*')
    .eq('creator_id', creatorRow.id)
    .order('created_at', { ascending: false });

  if (dlError) throw dlError;

  return {
    creator: mapCreatorFromDb(creatorRow),
    deals: (dealRows || []).map(mapDealFromDb)
  };
}

// 4. Tambah Deal Baru ke Database
export async function createDealInDb(creatorId, payload) {
  const { data, error } = await supabase
    .from('deals')
    .insert({
      creator_id: creatorId,
      brand_name: payload.brandName,
      campaign_title: payload.campaignTitle,
      source_type: payload.sourceType,
      agency_name: payload.agencyName,
      amount: payload.amount,
      deadline_date: payload.deadlineDate,
      payment_due_date: payload.paymentDueDate,
      status: payload.status || 'ON_GOING',
      deliverables: payload.deliverables,
      pic_name: payload.picName,
      pic_whatsapp: payload.picWhatsapp,
      is_public_cv: false
    })
    .select()
    .single();

  if (error) throw error;
  return mapDealFromDb(data);
}

// 5. Update Status / Opt-in CV Publik pada Deal
export async function updateDealInDb(dealId, patch) {
  const dbPatch = {};
  if (patch.status !== undefined) dbPatch.status = patch.status;
  if (patch.isPublicCv !== undefined) dbPatch.is_public_cv = patch.isPublicCv;
  if (patch.publicNote !== undefined) dbPatch.public_note = patch.publicNote;
  if (patch.contentUrl !== undefined) dbPatch.content_url = patch.contentUrl;

  const { data, error } = await supabase
    .from('deals')
    .update(dbPatch)
    .eq('id', dealId)
    .select()
    .single();

  if (error) throw error;
  return mapDealFromDb(data);
}

// 6. Pulihkan sesi login kreator saat halaman di-refresh (F5)
export async function restoreCreatorSession() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) return null;

  const { data: creatorRow, error: crError } = await supabase
    .from('creators')
    .select('*, creator_packages(*), manual_portfolios(*)')
    .eq('auth_user_id', session.user.id)
    .single();

  if (crError || !creatorRow) return null;

  const { data: dealRows } = await supabase
    .from('deals')
    .select('*')
    .eq('creator_id', creatorRow.id)
    .order('created_at', { ascending: false });

  return {
    creator: mapCreatorFromDb(creatorRow),
    deals: (dealRows || []).map(mapDealFromDb)
  };
}

// 7. Tambah & Hapus Paket Tarif (Rate Card)
export async function createPackageInDb(creatorId, payload) {
  const { data, error } = await supabase
    .from('creator_packages')
    .insert({
      creator_id: creatorId,
      title: payload.title,
      platform: payload.platform,
      description: payload.description || '',
      min_price: Number(payload.minPrice),
      max_price: Number(payload.maxPrice),
      delivery_days: Number(payload.deliveryDays || 5)
    })
    .select()
    .single();

  if (error) throw error;
  return {
    id: data.id,
    title: data.title,
    platform: data.platform,
    description: data.description || '',
    minPrice: Number(data.min_price),
    maxPrice: Number(data.max_price),
    deliveryDays: data.delivery_days || 5
  };
}

export async function deletePackageInDb(packageId) {
  const { error } = await supabase
    .from('creator_packages')
    .delete()
    .eq('id', packageId);

  if (error) throw error;
}

// 8. Update Profil & Status Ketersediaan Kreator
export async function updateCreatorProfileInDb(creatorId, patch) {
  const dbPatch = {};
  if (patch.fullName !== undefined) dbPatch.full_name = patch.fullName;
  if (patch.tagline !== undefined) dbPatch.tagline = patch.tagline;
  if (patch.bio !== undefined) dbPatch.bio = patch.bio;
  if (patch.location !== undefined) dbPatch.location = patch.location;
  if (patch.availabilityStatus !== undefined) dbPatch.availability_status = patch.availabilityStatus;
  if (patch.availableDate !== undefined) dbPatch.available_date = patch.availableDate;
  if (patch.publicWhatsapp !== undefined) dbPatch.public_whatsapp = patch.publicWhatsapp;
  if (patch.niches !== undefined) dbPatch.niches = patch.niches;
  if (patch.platforms !== undefined) dbPatch.platforms = patch.platforms;

  const { data, error } = await supabase
    .from('creators')
    .update(dbPatch)
    .eq('id', creatorId)
    .select('*, creator_packages(*), manual_portfolios(*)')
    .single();

  if (error) throw error;
  return mapCreatorFromDb(data);
}

// 9. Tambah Portofolio Manual
export async function createManualPortfolioInDb(creatorId, payload) {
  const { data, error } = await supabase
    .from('manual_portfolios')
    .insert({
      creator_id: creatorId,
      brand_name: payload.brandName,
      campaign_date: payload.campaignDate || '',
      deliverables: payload.deliverables || [],
      content_url: payload.contentUrl || '',
      public_note: payload.publicNote || ''
    })
    .select()
    .single();

  if (error) throw error;
  return {
    id: data.id,
    brandName: data.brand_name,
    campaignDate: data.campaign_date || '',
    deliverables: data.deliverables || [],
    contentUrl: data.content_url || '',
    publicNote: data.public_note || ''
  };
}