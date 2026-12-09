import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Summary from "@/app/(routes)/cart/components/summary";
import { useCart } from "@/hooks/use-cart";
import { gown, shirt } from "./fixtures";

const { post, searchParams, toast } = vi.hoisted(() => ({
  post: vi.fn(),
  searchParams: { current: new URLSearchParams() },
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("axios", () => ({ default: { post } }));
vi.mock("react-toastify", () => ({ toast }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => searchParams.current,
}));

describe("Summary", () => {
  beforeEach(() => {
    searchParams.current = new URLSearchParams();
    useCart.setState({ items: [gown, shirt] });
    post.mockResolvedValue({ data: { url: "https://checkout.stripe.test/s" } });
    toast.success.mockReset();
    toast.error.mockReset();
  });

  it("shows the order total in dollars", async () => {
    render(<Summary />);

    expect(await screen.findByText("$165.00")).toBeInTheDocument();
  });

  it("sends the product IDs to the admin's checkout and opens Stripe Checkout", async () => {
    const assign = vi.fn();
    vi.stubGlobal("location", { ...window.location, assign });
    const user = userEvent.setup();

    render(<Summary />);
    await user.click(screen.getByRole("button", { name: "Checkout" }));

    expect(post).toHaveBeenCalledWith(
      "https://admin.test/api/store-1/checkout",
      {
        productIds: ["gown", "shirt"],
      },
    );
    await waitFor(() =>
      expect(assign).toHaveBeenCalledWith("https://checkout.stripe.test/s"),
    );
  });

  it("empties the cart and confirms after a successful payment", async () => {
    searchParams.current = new URLSearchParams("success=1");

    render(<Summary />);

    await waitFor(() => expect(useCart.getState().items).toEqual([]));
    expect(toast.success).toHaveBeenCalledWith("Payment completed.");
  });

  it("keeps the cart and reports a problem when the payment is cancelled", async () => {
    searchParams.current = new URLSearchParams("canceled=1");

    render(<Summary />);

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Something went wrong."),
    );
    expect(useCart.getState().items).toEqual([gown, shirt]);
  });
});
