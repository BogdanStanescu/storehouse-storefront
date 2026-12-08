import { beforeEach, describe, expect, it, vi } from "vitest";
import getBillboards from "@/actions/get-billboards";
import getCategories from "@/actions/get-categories";
import getProduct from "@/actions/get-product";
import getProducts from "@/actions/get-products";
import { gown } from "./fixtures";

const fetchMock = vi.fn<typeof fetch>();
const API = "https://admin.test/api/store-1";

describe("admin API calls", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(async () => Response.json([gown]));
    vi.stubGlobal("fetch", fetchMock);
  });

  it("asks for the featured products of the store", async () => {
    await expect(getProducts({ isFeatured: true })).resolves.toEqual([gown]);
    expect(fetchMock).toHaveBeenCalledWith(`${API}/products?isFeatured=true`);
  });

  it("sends the category, colour and size filters and leaves out the empty ones", async () => {
    await getProducts({ categoryId: "dresses", sizeId: "m" });
    await getProducts({ categoryId: "dresses", colorId: "black", sizeId: "m" });

    expect(fetchMock.mock.calls.map(([url]) => `${url}`)).toEqual([
      `${API}/products?categoryId=dresses&sizeId=m`,
      `${API}/products?categoryId=dresses&colorId=black&sizeId=m`,
    ]);
  });

  it("reads one product, one billboard and the categories by their URLs", async () => {
    await getProduct({ id: "gown" });
    await getBillboards({ id: "billboard-1" });
    await getCategories();

    expect(fetchMock.mock.calls.map(([url]) => `${url}`)).toEqual([
      `${API}/products/gown`,
      `${API}/billboards/billboard-1`,
      `${API}/categories`,
    ]);
  });
});
