import { listCategories } from '@/lib/queries';
import { bundledImages } from '@/lib/images';
import ProductForm from '@/components/ProductForm';

export const metadata = { title: 'Add product' };

export default async function NewProduct() {
  const [categories, images] = await Promise.all([listCategories(), bundledImages()]);
  return <div><h1 className="text-3xl font-black text-white">Add product</h1><ProductForm categories={categories} images={images} /></div>;
}
