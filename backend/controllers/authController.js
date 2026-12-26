import { DEFAULT_CATEGORIES } from '../utils/validators.js';

/**
 * Ensures the authenticated user has a profile row and default categories.
 * Usually handled automatically by the PostgreSQL trigger `on_auth_user_created`,
 * and this acts as a safe RLS-compliant fallback if the trigger was not run yet.
 */
async function ensureUserSetup(supabase, user) {
  const fullName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    (user.email ? user.email.split('@')[0] : 'Friend');

  const avatarUrl =
    user.user_metadata?.avatar_url || user.user_metadata?.picture || null;

  const { data: existingProfile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  let profile = existingProfile;

  if (!profile) {
    const { data: inserted, error: insertError } = await supabase
      .from('profiles')
      .insert({
        id: user.id,
        full_name: fullName,
        email: user.email,
        avatar_url: avatarUrl,
        currency: 'INR',
      })
      .select()
      .single();

    if (!insertError) {
      profile = inserted;
    }
  } else if (
    (profile.full_name !== fullName || profile.avatar_url !== avatarUrl) &&
    avatarUrl
  ) {
    const { data: updated } = await supabase
      .from('profiles')
      .update({ full_name: fullName, avatar_url: avatarUrl, email: user.email })
      .eq('id', user.id)
      .select()
      .single();
    if (updated) profile = updated;
  }

  // Ensure default categories exist for brand-new accounts
  const { count } = await supabase
    .from('categories')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id);

  if (count === 0) {
    const rows = DEFAULT_CATEGORIES.map((cat) => ({
      user_id: user.id,
      name: cat.name,
      icon: cat.icon,
      color: cat.color,
      is_default: true,
    }));
    await supabase.from('categories').upsert(rows, {
      onConflict: 'user_id,name',
      ignoreDuplicates: true,
    });
  }

  return (
    profile || {
      id: user.id,
      full_name: fullName,
      email: user.email,
      avatar_url: avatarUrl,
      currency: 'INR',
    }
  );
}

/**
 * GET /api/auth/me
 * Returns the verified logged-in user's profile info.
 */
export async function getMe(req, res) {
  const profile = await ensureUserSetup(req.supabase, req.user);

  res.status(200).json({
    success: true,
    data: {
      id: req.user.id,
      email: req.user.email,
      full_name: profile.full_name,
      avatar_url: profile.avatar_url,
      currency: profile.currency || 'INR',
      created_at: profile.created_at || req.user.created_at,
    },
  });
}
