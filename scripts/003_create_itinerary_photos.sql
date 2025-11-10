-- Create itinerary photos table
create table if not exists public.itinerary_photos (
  id uuid primary key default gen_random_uuid(),
  itinerary_item_id uuid references public.itinerary_items(id) on delete cascade not null,
  photo_url text not null,
  caption text,
  created_at timestamp with time zone default now()
);

-- Enable RLS
alter table public.itinerary_photos enable row level security;

-- RLS policies for photos
create policy "Users can view photos of their own itinerary items"
  on public.itinerary_photos for select
  using (
    exists (
      select 1 from public.itinerary_items
      join public.itineraries on itineraries.id = itinerary_items.itinerary_id
      where itinerary_items.id = itinerary_photos.itinerary_item_id
      and itineraries.user_id = auth.uid()
    )
  );

create policy "Users can create photos for their own itinerary items"
  on public.itinerary_photos for insert
  with check (
    exists (
      select 1 from public.itinerary_items
      join public.itineraries on itineraries.id = itinerary_items.itinerary_id
      where itinerary_items.id = itinerary_photos.itinerary_item_id
      and itineraries.user_id = auth.uid()
    )
  );

create policy "Users can delete their own photos"
  on public.itinerary_photos for delete
  using (
    exists (
      select 1 from public.itinerary_items
      join public.itineraries on itineraries.id = itinerary_items.itinerary_id
      where itinerary_items.id = itinerary_photos.itinerary_item_id
      and itineraries.user_id = auth.uid()
    )
  );

-- Create index
create index itinerary_photos_item_id_idx on public.itinerary_photos(itinerary_item_id);
