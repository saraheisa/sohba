import type {
  AuthorRepository,
  DailyAyahRepository,
  KhateraRepository,
  SettingsRepository,
  TrailRepository,
} from "./ports/repositories";
import type {
  Clock,
  EventLog,
  HumanCheck,
  IdentityProvider,
  Ids,
  Notifier,
  QuranGateway,
  RateLimiter,
} from "./ports/services";

/** Everything a use case may touch. Built once per request by the composition root. */
export interface KhawaterDeps {
  khawater: KhateraRepository;
  authors: AuthorRepository;
  dailyAyat: DailyAyahRepository;
  settings: SettingsRepository;
  trail: TrailRepository;
  quran: QuranGateway;
  identity: IdentityProvider;
  limiter: RateLimiter;
  humanCheck: HumanCheck;
  notifier: Notifier;
  clock: Clock;
  ids: Ids;
  log: EventLog;
}
