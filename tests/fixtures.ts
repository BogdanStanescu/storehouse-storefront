import type { IProduct } from "@/types";

const dresses = {
  id: "dresses",
  name: "Dresses",
  billboard: {
    id: "billboard-1",
    label: "Soft layers",
    image_url: "https://res.cloudinary.test/b.jpg",
  },
};

export const product = (id: string, name: string, price: string): IProduct => ({
  id,
  name,
  price,
  isFeatured: true,
  category: dresses,
  size: { id: "m", name: "Medium", value: "M" },
  color: { id: "black", name: "Black", value: "#000000" },
  images: [{ id: `${id}-image`, url: `https://res.cloudinary.test/${id}.jpg` }],
});

export const gown = product("gown", "Black Evening Gown", "130");
export const shirt = product("shirt", "Red Check Shirt", "35");
