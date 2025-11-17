import fs from "fs";
import path from "path";
import { notFound } from "next/navigation";
import VideoPlayer from "@/components/VideoPlayer";
import ImagePlayer from "@/components/ImagePlayer";
import MenuPage from "@/components/MenuPage";

interface Page {
  slug: string;
  title: string;
  pageType: "video" | "image" | "menu";
  videos?: string[];
  images?: { src: string; duration: number }[];
  htmlContent?: string;
}

function getPageData(slug: string): Page | undefined {
  const dataFilePath = path.join(process.cwd(), "data", "config.json");
  try {
    if (fs.existsSync(dataFilePath)) {
      const fileContent = fs.readFileSync(dataFilePath, "utf-8");
      const pages: Page[] = JSON.parse(fileContent);
      return pages.find((page) => page.slug === slug);
    }
  } catch (error) {
    console.error("Error reading or parsing config.json:", error);
  }
  return undefined;
}

export default async function DynamicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = getPageData(slug);

  if (!page) {
    notFound();
  }

  switch (page.pageType) {
    case "video":
      return <VideoPlayer videos={page.videos || []} />;
    case "image":
      return <ImagePlayer images={page.images || []} />;
    case "menu":
      return <MenuPage htmlContent={page.htmlContent || ""} />;
    default:
      notFound();
  }
}

// This function is needed for static generation.
// It tells Next.js which slugs to pre-render.
export async function generateStaticParams() {
  const dataFilePath = path.join(process.cwd(), "data", "config.json");
  try {
    if (fs.existsSync(dataFilePath)) {
      const fileContent = fs.readFileSync(dataFilePath, "utf-8");
      const pages: Page[] = JSON.parse(fileContent);
      return pages.map((page) => ({
        slug: page.slug,
      }));
    }
  } catch (error) {
    console.error("Error reading or parsing config.json:", error);
  }
  return [];
}
