import axiosClient from "@/shared/api/axiosClient";

// GET /api/menu -> { pizzas }
export const fetchMenu = (category) =>
  axiosClient
    .get("/menu", { params: category ? { category } : undefined })
    .then((r) => r.data.pizzas ?? []);

// GET /api/ingredients -> { ingredients, byCategory }
export const fetchIngredients = () =>
  axiosClient.get("/ingredients").then((r) => ({
    ingredients: r.data.ingredients ?? [],
    byCategory: {
      base: [],
      sauce: [],
      cheese: [],
      vegetable: [],
      ...(r.data.byCategory ?? {}),
    },
  }));
