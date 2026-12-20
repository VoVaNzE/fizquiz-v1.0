import type { ComponentType } from "react";
import { createBrowserRouter } from "react-router";
import { Home } from "./components/Home";
import { TopicsList } from "./components/TopicsList";

// Тяжёлые/редкие экраны грузятся отдельными чанками (react-router lazy):
// TopicDetail тянет react-pdf + pdf.js, дуэли/профиль нужны не всем и не сразу.
// Главная и список тем остаются в основном бандле — это точки входа.
const lazyComponent =
  (load: () => Promise<Record<string, unknown>>, name: string) => async () => ({
    Component: (await load())[name] as ComponentType,
  });

export const router = createBrowserRouter([
  { path: "/", Component: Home },
  { path: "/subjects/:subjectId", Component: TopicsList },
  {
    path: "/subjects/:subjectId/topics/:topicId",
    lazy: lazyComponent(() => import("./components/TopicDetail"), "TopicDetail"),
  },
  {
    path: "/login",
    lazy: lazyComponent(() => import("./components/LoginPage"), "LoginPage"),
  },
  {
    path: "/register",
    lazy: lazyComponent(() => import("./components/RegisterPage"), "RegisterPage"),
  },
  {
    path: "/duel",
    lazy: lazyComponent(() => import("./components/DuelHome"), "DuelHome"),
  },
  {
    path: "/duel/join/:code",
    lazy: lazyComponent(() => import("./components/DuelHome"), "DuelHome"),
  },
  {
    path: "/duel/:id",
    lazy: lazyComponent(() => import("./components/DuelRoom"), "DuelRoom"),
  },
  {
    path: "/leaderboard",
    lazy: lazyComponent(() => import("./components/LeaderboardPage"), "LeaderboardPage"),
  },
  {
    path: "/profile",
    lazy: lazyComponent(() => import("./components/ProfilePage"), "ProfilePage"),
  },
  {
    path: "/profile/:username",
    lazy: lazyComponent(() => import("./components/ProfilePage"), "ProfilePage"),
  },
  {
    path: "*",
    lazy: lazyComponent(() => import("./components/NotFound"), "NotFound"),
  },
]);
