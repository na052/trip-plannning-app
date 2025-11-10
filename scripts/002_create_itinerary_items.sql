-- Create itinerary items table
create table if not exists public.itinerary_items (
  id uuid primary key default gen_random_uuid(),
  itinerary_id uuid references public.itineraries(id) on delete cascade not null,
  date date not null,
  time time,
  destination text not null,
  transport_method text,
  travel_duration text,
  url text,
  notes text,
  sort_order int default 0,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Enable RLS
alter table public.itinerary_items enable row level security;

-- RLS policies for itinerary_items
-- Users can view items if they own the parent itinerary
create policy "Users can view items of their own itineraries"
  on public.itinerary_items for select
  using (
    exists (
      select 1 from public.itineraries
      where itineraries.id = itinerary_items.itinerary_id
      and itineraries.user_id = auth.uid()
    )
  );

create policy "Users can create items for their own itineraries"
  on public.itinerary_items for insert
  with check (
    exists (
      select 1 from public.itineraries
      where itineraries.id = itinerary_items.itinerary_id
      and itineraries.user_id = auth.uid()
    )
  );

create policy "Users can update items of their own itineraries"
  on public.itinerary_items for update
  using (
    exists (
      select 1 from public.itineraries
      where itineraries.id = itinerary_items.itinerary_id
      and itineraries.user_id = auth.uid()
    )
  );

create policy "Users can delete items of their own itineraries"
  on public.itinerary_items for delete
  using (
    exists (
      select 1 from public.itineraries
      where itineraries.id = itinerary_items.itinerary_id
      and itineraries.user_id = auth.uid()
    )
  );

-- Create indexes
create index itinerary_items_itinerary_id_idx on public.itinerary_items(itinerary_id);
create index itinerary_items_date_idx on public.itinerary_items(date);
