import ProductEditClient from "./ProductEditClient";
import { fetchProductsFromSupabase } from "@/features/products/productService";

export async function generateStaticParams() {
  const ids = new Set<string>(["preview"]);
  try {
    const products = await fetchProductsFromSupabase();
    if (Array.isArray(products)) {
      products.forEach((p) => {
        if (p?.id) ids.add(String(p.id));
      });
    }
  } catch {}
  return Array.from(ids).map((id) => ({ id }));
}

export default function EditProductPage() {
  return <ProductEditClient />;
}

