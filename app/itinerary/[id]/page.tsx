import { createClient } from "@/lib/supabase/server"
import { redirect, notFound } from "next/navigation"
import { ItineraryView } from "@/components/itinerary-view"
import { ItineraryHeader } from "@/components/itinerary-header"

export default async function ItineraryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) {
    redirect("/auth/login")
  }

  const { data: itinerary, error } = await supabase.from("itineraries").select("*").eq("id", id).single()

  if (error || !itinerary) {
    notFound()
  }

  const { data: items } = await supabase
    .from("itinerary_items")
    .select("*")
    .eq("itinerary_id", id)
    .order("date", { ascending: true })
    .order("time", { ascending: true })
    .order("sort_order", { ascending: true })

  const isOwner = itinerary.user_id === user.id

  return (
    <div className="min-h-screen bg-background">
      <ItineraryHeader />

      <main className="container mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <ItineraryView itinerary={itinerary} items={items || []} isOwner={isOwner} currentUserId={user.id} />
      </main>
    </div>
  )
}
