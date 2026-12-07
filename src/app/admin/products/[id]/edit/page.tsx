import { notFound } from 'next/navigation';
import { getProduct, listCategories } from '@/lib/queries';
import { bundledImages } from '@/lib/images';
import { isId } from '@/lib/validation';
import ProductForm from '@/components/ProductForm';

export const metadata = { title: 'Edit product' };

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = isId(id) ? await getProduct(id) : null;
  if (!product) notFound();
  const [categories, images] = await Promise.all([listCategories(), bundledImages()]);
  return <div><h1 className="text-3xl font-black text-white">Edit product</h1><ProductForm categories={categories} images={images} product={product} /></div>;
}
