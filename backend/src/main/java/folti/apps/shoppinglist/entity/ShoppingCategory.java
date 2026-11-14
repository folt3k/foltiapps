package folti.apps.shoppinglist.entity;

import folti.apps.shared.ts.TsType;
import lombok.Getter;
import lombok.RequiredArgsConstructor;

@TsType
@Getter
@RequiredArgsConstructor
public enum ShoppingCategory {
  BREAD("Pieczywo"),
  VEGETABLES_FRUITS("Warzywa i owoce"),
  SWEETS("Słodycze"),
  NUTS("Bakalie"),
  DAIRY("Nabiał"),
  MEAT("Mięso"),
  BULK("Artykuły sypkie"),
  DRINKS("Napoje"),
  CHEMICALS("Chemia"),
  SPICES_LIQUIDS("Przyprawy i artykuły płynne"),
  OTHER("Inne");

  private final String label;
}
