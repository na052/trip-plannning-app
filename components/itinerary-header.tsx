"use client"

import { Button } from "@/components/ui/button"
import Link from "next/link"
import { ArrowLeft, MapPin } from "lucide-react"

export function ItineraryHeader() {
  return (
    <header className="sticky top-0 z-10 border-b bg-white/95 backdrop-blur-md shadow-sm">
      <div className="container mx-auto px-4 py-4 flex items-center gap-4">
        <Button asChild variant="ghost" size="sm">
          <Link href="/" className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            戻る
          </Link>
        </Button>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
            <MapPin className="h-4 w-4 text-primary-foreground" />
          </div>
          <h1 className="text-lg font-bold text-foreground">旅のしおり</h1>
        </div>
      </div>
    </header>
  )
}
