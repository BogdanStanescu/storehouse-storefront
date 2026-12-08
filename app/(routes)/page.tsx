import getBillboards from "@/actions/get-billboards";
import getProducts from "@/actions/get-products";
import Billboard from "@/components/billboard";
import ProductList from "@/components/product-list";
import Container from "@/components/ui/container";
import React from "react";

export const revalidate = 0;

const Home = async () => {
  const products = await getProducts({ isFeatured: true });

  const billboards = await getBillboards({
    id: process.env.NEXT_PUBLIC_BILLBOARD_ID ?? "",
  });

  return (
    <Container>
      <div className="space-y-10 mb-10">
        <Billboard billboard={billboards} />

        <div className="flex flex-col gap-y-8 px-4 sm:px-6 lg:px-8">
          <ProductList title="Featured Products" products={products} />
        </div>
      </div>
    </Container>
  );
};

export default Home;
