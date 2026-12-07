import { env } from "cloudflare:workers";
import { notFound } from "next/navigation";
import Reader from "../../../studio/Reader";
import { samples } from "../../../studio/samples";
export const dynamic = "force-dynamic";
export default async function Page({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const { key } = await params;
  const sample = samples.find((x) => x.id === key);
  if (sample) return <Reader {...sample} />;
  const row = await env.DB?.prepare(
    "SELECT title,track,topic,published FROM lessons WHERE share=? AND published IS NOT NULL",
  )
    .bind(key)
    .first<{
      title: string;
      track: string;
      topic: string;
      published: string;
    }>();
  if (!row) notFound();
  return (
    <Reader
      id={key}
      title={row.title}
      track={row.track}
      topic={row.topic}
      guide={JSON.parse(row.published)}
    />
  );
}
