import { listCategories } from '@/lib/queries';
import CategoryManager from '@/components/CategoryManager';

export const metadata = { title: 'Manage categories' };

export default async function AdminCategories() {
  return <div><h1 className="text-3xl font-black text-white">Categories</h1><CategoryManager categories={await listCategories()} /></div>;
}
