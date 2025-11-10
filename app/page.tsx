import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Plus, MapPin, Users } from "lucide-react"

export default async function HomePage() {
  const supabase = await createClient()

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    redirect("/auth/login")
  }

  const { data: ownedItineraries } = await supabase
    .from("itineraries")
    .select("*")
    .eq("user_id", user.id)
    .order("start_date", { ascending: false })

  const { data: sharedItineraryIds } = await supabase
    .from("itinerary_shares")
    .select("itinerary_id")
    .eq("user_id", user.id)

  const sharedIds = sharedItineraryIds?.map((s) => s.itinerary_id) || []

  const { data: sharedItineraries } =
    sharedIds.length > 0
      ? await supabase.from("itineraries").select("*").in("id", sharedIds).order("start_date", { ascending: false })
      : { data: [] }

  const allItineraries = [...(ownedItineraries || []), ...(sharedItineraries || [])]

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 border-b border-border bg-card shadow-sm">
        <div className="container mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-sm">
              <MapPin className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-foreground">旅のしおり</h1>
              <p className="text-xs text-muted-foreground hidden sm:block">Travel Planner</p>
            </div>
          </div>
          <form action="/auth/logout" method="post">
            <Button variant="ghost" size="sm" type="submit">
              ログアウト
            </Button>
          </form>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-6 mb-8 sm:mb-12">
          <div>
            <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-2 text-balance">マイ旅行</h2>
            <p className="text-base sm:text-lg text-muted-foreground">仲間と一緒に旅行を計画しましょう</p>
          </div>
          <Button asChild size="lg" className="gap-2 shadow-md hover:shadow-lg transition-all w-full sm:w-auto">
            <Link href="/itinerary/new">
              <Plus className="h-5 w-5" />
              新しい旅行
            </Link>
          </Button>
        </div>

        {!allItineraries || allItineraries.length === 0 ? (
          <Card className="border-dashed border-2 border-border bg-card shadow-sm">
            <CardHeader className="text-center pb-4">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <MapPin className="h-8 w-8 text-primary" />
              </div>
              <CardTitle className="text-xl sm:text-2xl">旅行計画がありません</CardTitle>
              <CardDescription className="text-sm sm:text-base">
                最初の旅行計画を作成して、素敵な旅の準備を始めましょう
              </CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center pb-8">
              <Button asChild size="lg" className="gap-2 shadow-md">
                <Link href="/itinerary/new">
                  <Plus className="h-5 w-5" />
                  旅行を作成
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {allItineraries.map((itinerary) => {
              const isShared = sharedIds.includes(itinerary.id)
              return (
                <Link key={itinerary.id} href={`/itinerary/${itinerary.id}`}>
                  <Card className="hover:shadow-lg transition-all hover:-translate-y-1 cursor-pointer h-full bg-card shadow-sm">
                    <CardHeader>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <CardTitle className="line-clamp-1 text-pretty text-lg sm:text-xl">{itinerary.title}</CardTitle>
                        {isShared && (
                          <div className="flex-shrink-0">
                            <Users className="h-4 w-4 text-accent" />
                          </div>
                        )}
                      </div>
                      <CardDescription className="line-clamp-2 leading-relaxed text-sm">
                        {itinerary.description || "説明なし"}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-muted-foreground">
                        <MapPin className="h-4 w-4 flex-shrink-0" />
                        <span>{new Date(itinerary.start_date).toLocaleDateString("ja-JP")}</span>
                        <span>〜</span>
                        <span>{new Date(itinerary.end_date).toLocaleDateString("ja-JP")}</span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
