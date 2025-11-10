import { createClient } from "@/lib/supabase/server"
import { generateText } from "ai"

export async function POST(request: Request) {
  try {
    const { itineraryId, prompt } = await request.json()

    if (!itineraryId || !prompt) {
      return Response.json({ error: "Itinerary ID and prompt are required" }, { status: 400 })
    }

    const supabase = await createClient()

    // Verify user is authenticated
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Verify user has access to this itinerary
    const { data: itinerary, error: itineraryError } = await supabase
      .from("itineraries")
      .select("*")
      .eq("id", itineraryId)
      .single()

    if (itineraryError || !itinerary) {
      return Response.json({ error: "Itinerary not found" }, { status: 404 })
    }

    // Check if user is owner or has shared access
    const isOwner = itinerary.user_id === user.id
    if (!isOwner) {
      const { data: sharedAccess } = await supabase
        .from("itinerary_shares")
        .select("*")
        .eq("itinerary_id", itineraryId)
        .eq("user_id", user.id)
        .single()

      if (!sharedAccess) {
        return Response.json({ error: "Access denied" }, { status: 403 })
      }
    }

    // Get existing itinerary items for context
    const { data: existingItems } = await supabase
      .from("itinerary_items")
      .select("*")
      .eq("itinerary_id", itineraryId)
      .order("date", { ascending: true })
      .order("time", { ascending: true })

    const existingItemsContext =
      existingItems && existingItems.length > 0
        ? `\n\nExisting items in the itinerary:\n${existingItems.map((item) => `- ${item.date} ${item.time || ""}: ${item.title} ${item.location ? `at ${item.location}` : ""}`).join("\n")}`
        : ""

    // Generate itinerary items using AI
    const systemPrompt = `You are a helpful travel planning assistant. Generate detailed itinerary items based on the user's request.
    
Travel details:
- Title: ${itinerary.title}
- Description: ${itinerary.description || "No description"}
- Start date: ${itinerary.start_date}
- End date: ${itinerary.end_date}${existingItemsContext}

Return a JSON array of itinerary items. Each item should have:
- title: string (activity name)
- description: string (detailed description)
- date: string (YYYY-MM-DD format, must be between start_date and end_date)
- time: string (HH:MM format in 24-hour time, e.g., "09:00", "14:30") - make realistic times
- location: string (specific location or venue)

Generate between 3-8 items depending on the trip duration and request. Ensure times are realistic and well-spaced throughout each day (e.g., breakfast at 08:00, lunch at 12:00, activities with 2-3 hour gaps).

IMPORTANT: Return ONLY valid JSON, no markdown formatting, no code blocks, no explanations.`

    const { text } = await generateText({
      model: "openai/gpt-4o-mini",
      system: systemPrompt,
      prompt: prompt,
    })

    // Parse the generated items
    let generatedItems
    try {
      // Try to extract JSON if it's wrapped in markdown code blocks
      const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/)
      const jsonText = jsonMatch ? jsonMatch[1] : text
      generatedItems = JSON.parse(jsonText)
    } catch (parseError) {
      console.error("Failed to parse AI response:", text)
      return Response.json({ error: "Failed to parse AI response", details: text }, { status: 500 })
    }

    // Validate and insert items
    if (!Array.isArray(generatedItems)) {
      return Response.json({ error: "Invalid response format" }, { status: 500 })
    }

    const itemsToInsert = generatedItems.map((item, index) => ({
      itinerary_id: itineraryId,
      title: item.title,
      description: item.description || null,
      date: item.date,
      time: item.time || null,
      location: item.location || null,
      sort_order: (existingItems?.length || 0) + index,
    }))

    const { data: insertedItems, error: insertError } = await supabase
      .from("itinerary_items")
      .insert(itemsToInsert)
      .select()

    if (insertError) {
      console.error("Failed to insert items:", insertError)
      return Response.json({ error: "Failed to save itinerary items", details: insertError }, { status: 500 })
    }

    return Response.json({ items: insertedItems })
  } catch (error) {
    console.error("Error generating itinerary:", error)
    return Response.json({ error: "Internal server error" }, { status: 500 })
  }
}
