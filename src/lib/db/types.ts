// Written by hand to match supabase/migrations. Replace with `npm run db:types` once the local
// database runs.
type Table<Row, Required extends keyof Row = never> = {
  Row: Row;
  Insert: Pick<Row, Required> & Partial<Row>;
  Update: Partial<Row>;
  Relationships: [];
};
type Rel<Name extends string, Col extends string, Ref extends string> = {
  foreignKeyName: Name;
  columns: [Col];
  isOneToOne: false;
  referencedRelation: Ref;
  referencedColumns: ["id"];
};
type With<T, R extends unknown[]> = Omit<T, "Relationships"> & { Relationships: R };

export type Database = {
  public: {
    Tables: {
      brands: Table<{ id: string; name: string; franchise: boolean }, "name">;
      places: With<
        Table<
          {
            id: string;
            brand_id: string;
            unit: string | null;
            slug: string;
            instagram: string | null;
            address: string | null;
            neighborhood: string | null;
            lat: number | null;
            lng: number | null;
            maps_url: string | null;
            status: "published" | "draft" | "closed";
            import_key: string | null;
            created_at: string;
            updated_at: string;
          },
          "brand_id" | "slug"
        >,
        [Rel<"places_brand_id_fkey", "brand_id", "brands">]
      >;
      tags: Table<
        {
          id: number;
          slug: string;
          label: string;
          position: number;
          kind: "item" | "lugar";
          active: boolean;
        },
        "slug" | "label" | "position" | "kind"
      >;
      place_tags: With<
        Table<{ place_id: string; tag_id: number }, "place_id" | "tag_id">,
        [
          Rel<"place_tags_place_id_fkey", "place_id", "places">,
          Rel<"place_tags_tag_id_fkey", "tag_id", "tags">,
        ]
      >;
      reviews: With<
        Table<
          { id: number; place_id: string; place_hash: string; created_at: string; day: string },
          "place_id" | "place_hash"
        >,
        [Rel<"reviews_place_id_fkey", "place_id", "places">]
      >;
      review_tags: With<
        Table<
          { review_id: number; tag_id: number; kind: "liked" | "improve" },
          "review_id" | "tag_id" | "kind"
        >,
        [
          Rel<"review_tags_review_id_fkey", "review_id", "reviews">,
          Rel<"review_tags_tag_id_fkey", "tag_id", "tags">,
        ]
      >;
      submission_log: Table<{ id: number; net_hash: string; created_at: string }, "net_hash">;
      admins: Table<{ email: string }, "email">;
      dev_settings: Table<{ key: string; value: string }, "key" | "value">;
    };
    Views: Record<never, never>;
    Functions: {
      is_admin: { Args: Record<never, never>; Returns: boolean };
      save_review: {
        Args: {
          p_place: string;
          p_place_hash: string;
          p_net_hash: string;
          p_liked: string[];
          p_improve: string[];
        };
        Returns: string;
      };
      place_badges: {
        Args: Record<never, never>;
        Returns: {
          place_id: string;
          badges: string[];
          improve: string[];
          liked_counts: Record<string, number>;
        }[];
      };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
