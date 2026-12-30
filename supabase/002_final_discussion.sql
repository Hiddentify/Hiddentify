-- Apply in Supabase SQL Editor before enabling final-accusation chat.
begin;
create table if not exists public.final_discussion_messages (
  id text primary key,
  session_id text not null references public.game_sessions(id) on delete cascade,
  sender_player_id text not null references public.players(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 280),
  created_at timestamptz not null default now()
);
create index if not exists idx_final_discussion_room_time on public.final_discussion_messages(session_id, created_at desc, id);
create index if not exists idx_final_discussion_sender_time on public.final_discussion_messages(sender_player_id, created_at desc);
alter table public.final_discussion_messages enable row level security;
revoke all on public.final_discussion_messages from anon, authenticated;
commit;
