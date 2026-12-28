-- Contador do plano gratuito da Cloudflare. "day" em UTC, quando o limite diário zera.
create table if not exists daily_requests (
  day text primary key,
  total integer not null
) without rowid;
