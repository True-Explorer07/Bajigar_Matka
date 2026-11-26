import AppShell from "@/components/AppShell";
import { isTestDemoEnabled } from "@/lib/demo";
export default async function Page({ params }: { params: Promise<{ slug?: string[] }> }) {
  const { slug = [] } = await params;
  return <AppShell pageKey={slug.join("/") || "home"} demoSignupEnabled={isTestDemoEnabled()} />;
}
