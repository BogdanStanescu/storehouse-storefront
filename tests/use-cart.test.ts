import { beforeEach, describe, expect, it, vi } from "vitest";
import { useCart } from "@/hooks/use-cart";
import { gown, shirt } from "./fixtures";

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock("react-toastify", () => ({ toast }));

describe("useCart", () => {
  beforeEach(() => {
    useCart.setState({ items: [] });
    toast.success.mockReset();
    toast.error.mockReset();
  });

  it("adds a product and confirms it", () => {
    useCart.getState().addItem(gown);

    expect(useCart.getState().items).toEqual([gown]);
    expect(toast.success).toHaveBeenCalledWith(
      "Item added to cart successfully!",
    );
  });

  it("refuses the same product twice, since every product is sold once", () => {
    useCart.getState().addItem(gown);
    useCart.getState().addItem(gown);

    expect(useCart.getState().items).toEqual([gown]);
    expect(toast.error).toHaveBeenCalledWith("Item already exists in cart!");
  });

  it("removes one product and keeps the rest", () => {
    useCart.getState().addItem(gown);
    useCart.getState().addItem(shirt);
    useCart.getState().removeItem("gown");

    expect(useCart.getState().items).toEqual([shirt]);
    expect(toast.success).toHaveBeenLastCalledWith(
      "Item removed from cart successfully!",
    );
  });

  it("empties the cart", () => {
    useCart.getState().addItem(gown);
    useCart.getState().addItem(shirt);
    useCart.getState().removeAll();

    expect(useCart.getState().items).toEqual([]);
  });

  it("keeps the cart in localStorage so it survives a reload", () => {
    useCart.getState().addItem(shirt);

    const stored = JSON.parse(localStorage.getItem("cart-storage") ?? "{}");

    expect(stored.state.items).toEqual([shirt]);
  });
});
