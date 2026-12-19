import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export const runtime = 'edge'
export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder-project.supabase.co'
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key'

    // Create client for public aggregate counts
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Totals come from a security-definer function: RLS hides other people's rows
    // from an anonymous visitor, so a direct count would always be zero.
    const statsResult = await supabase.rpc('landing_public_stats')
    const totals = (statsResult.data || {}) as Record<string, number>

    const cmsResult = await supabase
      .from('site_settings')
      .select('value')
      .eq('key', 'landing_page_content')
      .maybeSingle()
    const plansResult = await supabase
      .from('subscription_plans')
      .select('*')
      .eq('is_active', true)
      .order('price_monthly', { ascending: true })

    const realStats = {
      total_users: Number(totals.total_users || 0),
      completed_tasks: Number(totals.completed_tasks || 0),
      tracked_habits: Number(totals.tracked_habits || 0),
      active_subscriptions: Number(totals.active_subscriptions || 0),
      available_templates: Number(totals.available_templates || 0),
    }

    const cmsContent = cmsResult.data?.value ?? null
    const plans = plansResult.data ?? []

    return NextResponse.json(
      {
        success: true,
        stats: realStats,
        cms: cmsContent,
        plans: plans,
        timestamp: new Date().toISOString(),
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
        },
      }
    )
  } catch (error: any) {
    console.error('Error fetching landing stats:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to aggregate public statistics',
        stats: {
          total_users: 0,
          completed_tasks: 0,
          tracked_habits: 0,
          active_subscriptions: 0,
          available_templates: 0,
        },
      },
      { status: 200 } // return 200 with fallback so client never crashes
    )
  }
}
