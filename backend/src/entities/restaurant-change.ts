// What a visitor says is wrong with a restaurant, or what changed. The admin
// edits the restaurant by hand and then marks the change as applied, or
// rejects it.
export type RestaurantChangeStatus = 'pending' | 'applied' | 'rejected';

// The decisions the admin can take, from a pending change.
export type RestaurantChangeDecision = Exclude<
  RestaurantChangeStatus,
  'pending'
>;

export interface RestaurantChange {
  id: string;
  restaurantId: string;
  text: string;
  status: RestaurantChangeStatus;
  createdAt: Date;
  updatedAt: Date;
}

// The list shown to the admin, with the name of the restaurant.
export interface RestaurantChangeListItem extends RestaurantChange {
  restaurantName: string;
}
