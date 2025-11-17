import fs from "fs";
import path from "path";
import Link from "next/link";
import { Video, Image, Menu } from 'lucide-react';

interface Page {
  slug: string;
  title: string;
  pageType: string;
}

const iconMap = {
  video: <Video className="w-8 h-8 text-blue-500" />,
  image: <Image className="w-8 h-8 text-green-500" />,
  menu: <Menu className="w-8 h-8 text-purple-500" />,
};

export default function Home() {
  const dataFilePath = path.join(process.cwd(), "data", "config.json");
  let pages: Page[] = [];

  try {
    if (fs.existsSync(dataFilePath)) {
      const fileContent = fs.readFileSync(dataFilePath, "utf-8");
      pages = JSON.parse(fileContent);
    }
  } catch (error) {
    console.error("Error reading or parsing config.json:", error);
  }

  if (pages.length === 0) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100">
        <p className="text-lg text-gray-600">No pages found. Please create a `config.json` file in the `data` directory.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4">
      <h1 className="text-4xl font-bold mb-8">Available Pages</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 w-full max-w-6xl">
        {pages.map((page) => (
          <Link key={page.slug} href={`/pages/${page.slug}`} className="block p-6 bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow duration-300">
            <div className="flex items-center mb-4">
              {iconMap[page.pageType.toLowerCase() as keyof typeof iconMap]}
              <h2 className="text-xl font-bold ml-4 text-gray-800">{page.title}</h2>
            </div>
            <p className="text-gray-600 capitalize">{page.pageType}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
