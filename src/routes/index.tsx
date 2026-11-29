import { createFileRoute } from "@tanstack/react-router";
import { Gate } from "@/components/game/GameApp";

export const Route = createFileRoute("/")({ component: Gate });
