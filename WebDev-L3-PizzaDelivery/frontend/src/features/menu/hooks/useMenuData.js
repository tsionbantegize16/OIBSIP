import { useCallback, useEffect, useState } from "react";
import { fetchMenu, fetchIngredients } from "@/features/menu/api/menuApi";
import { getErrorMessage } from "@/shared/api/axiosClient";

const EMPTY_BY_CATEGORY = { base: [], sauce: [], cheese: [], vegetable: [] };

/**
 * Loads the preset menu and the ingredients in parallel. Each part has its
 * own error so a failing ingredients call doesn't hide the menu (and vice versa).
 */
export function useMenuData() {
  const [state, setState] = useState({
    pizzas: [],
    ingredients: [],
    byCategory: EMPTY_BY_CATEGORY,
    loading: true,
    menuError: "",
    ingredientsError: "",
  });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.allSettled([fetchMenu(), fetchIngredients()]).then(([menu, ing]) => {
      if (!active) return;
      setState({
        pizzas: menu.status === "fulfilled" ? menu.value : [],
        ingredients: ing.status === "fulfilled" ? ing.value.ingredients : [],
        byCategory: ing.status === "fulfilled" ? ing.value.byCategory : EMPTY_BY_CATEGORY,
        loading: false,
        menuError: menu.status === "rejected" ? getErrorMessage(menu.reason, "Could not load the menu.") : "",
        ingredientsError:
          ing.status === "rejected" ? getErrorMessage(ing.reason, "Could not load ingredients.") : "",
      });
    });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  // Refetch (e.g. "Try again" or to refresh live stock levels).
  const reload = useCallback(() => {
    setState((s) => ({ ...s, loading: true }));
    setReloadKey((k) => k + 1);
  }, []);

  return { ...state, reload };
}
