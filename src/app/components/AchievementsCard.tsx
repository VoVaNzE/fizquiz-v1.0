import { useEffect, useState } from "react";
import { Card } from "./ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import {
  Footprints,
  BookOpen,
  Medal,
  Star,
  Target,
  BookOpenCheck,
  Flame,
  Swords,
  Trophy,
  TrendingUp,
  Send,
  Award,
  Loader2,
  Lock,
} from "lucide-react";
import { Achievement, fetchMyAchievements, fetchAchievementsByUsername } from "../services/achievementService";

const ICONS: Record<string, typeof Award> = {
  footprints: Footprints,
  "book-open": BookOpen,
  medal: Medal,
  star: Star,
  target: Target,
  "book-open-check": BookOpenCheck,
  flame: Flame,
  swords: Swords,
  trophy: Trophy,
  "trending-up": TrendingUp,
  send: Send,
};

function AchievementBadge({ achievement }: { achievement: Achievement }) {
  const Icon = ICONS[achievement.icon] || Award;

  return (
    <Popover>
      {/* Клик/тап открывает описание — на телефоне hover-подсказки не видно */}
      <PopoverTrigger asChild>
        <button
          type="button"
          title={achievement.description}
          className={`flex flex-col items-center gap-1.5 rounded-xl border-2 p-3 text-center transition-opacity ${
            achievement.unlocked
              ? "border-achievement/40 bg-achievement/5"
              : "border-border opacity-45"
          }`}
        >
          <div
            className={`rounded-full p-2 ${
              achievement.unlocked ? "bg-achievement text-white" : "bg-muted text-muted-foreground"
            }`}
          >
            {achievement.unlocked ? <Icon size={18} /> : <Lock size={16} />}
          </div>
          <p className="text-xs leading-tight">{achievement.title}</p>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-64" align="center">
        <div className="flex items-start gap-3">
          <span
            className={`inline-flex size-9 shrink-0 items-center justify-center rounded-full ${
              achievement.unlocked ? "bg-achievement text-white" : "bg-muted text-muted-foreground"
            }`}
          >
            {achievement.unlocked ? <Icon size={16} /> : <Lock size={14} />}
          </span>
          <div className="min-w-0">
            <p className="text-sm">{achievement.title}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{achievement.description}</p>
            <p
              className={`mt-1.5 text-xs ${
                achievement.unlocked ? "text-achievement" : "text-muted-foreground"
              }`}
            >
              {achievement.unlocked ? "Открыто" : "Ещё не открыто"}
            </p>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function AchievementsCard({ token, username }: { token?: string; username?: string }) {
  const [data, setData] = useState<{ achievements: Achievement[]; unlockedCount: number; totalCount: number } | null>(
    null
  );
  const [error, setError] = useState("");

  useEffect(() => {
    const load = token ? fetchMyAchievements(token) : username ? fetchAchievementsByUsername(username) : null;
    if (!load) return;
    load.then(setData).catch(() => setError("Не удалось загрузить достижения"));
  }, [token, username]);

  if (error) return null;
  if (!data) {
    return (
      <Card className="items-center justify-center p-6">
        <Loader2 className="animate-spin text-muted-foreground" size={22} />
      </Card>
    );
  }

  return (
    <Card className="gap-0 p-5 sm:p-6">
      <div className="mb-4 flex items-center gap-3">
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-achievement/15 text-achievement">
          <Award size={20} />
        </span>
        <div>
          <h3 className="text-base">Достижения</h3>
          <p className="text-sm text-muted-foreground">
            Открыто {data.unlockedCount} из {data.totalCount} · нажмите на значок, чтобы узнать условие
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {data.achievements.map((a) => (
          <AchievementBadge key={a.id} achievement={a} />
        ))}
      </div>
    </Card>
  );
}
