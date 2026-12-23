export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      admins: {
        Row: {
          email: string;
        };
        ComputedFields: never;
        Insert: {
          email: string;
        };
        Update: {
          email?: string;
        };
        Relationships: [];
      };
      brands: {
        Row: {
          franchise: boolean;
          id: string;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          franchise?: boolean;
          id?: string;
          name: string;
        };
        Update: {
          franchise?: boolean;
          id?: string;
          name?: string;
        };
        Relationships: [];
      };
      dev_settings: {
        Row: {
          key: string;
          value: string;
        };
        ComputedFields: never;
        Insert: {
          key: string;
          value: string;
        };
        Update: {
          key?: string;
          value?: string;
        };
        Relationships: [];
      };
      place_tags: {
        Row: {
          place_id: string;
          tag_id: number;
        };
        ComputedFields: never;
        Insert: {
          place_id: string;
          tag_id: number;
        };
        Update: {
          place_id?: string;
          tag_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: "place_tags_place_id_fkey";
            columns: ["place_id"];
            isOneToOne: false;
            referencedRelation: "places";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "place_tags_tag_id_fkey";
            columns: ["tag_id"];
            isOneToOne: false;
            referencedRelation: "tags";
            referencedColumns: ["id"];
          },
        ];
      };
      place_suggestions: {
        Row: {
          address: string;
          created_at: string;
          dishes: Json;
          improve: string[];
          liked: string[];
          id: number;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          address: string;
          created_at?: string;
          dishes?: Json;
          improve?: string[];
          liked?: string[];
          id?: never;
          name: string;
        };
        Update: {
          address?: string;
          created_at?: string;
          dishes?: Json;
          improve?: string[];
          liked?: string[];
          id?: never;
          name?: string;
        };
        Relationships: [];
      };
      place_photos: {
        Row: {
          approved: boolean;
          created_at: string;
          id: number;
          path: string;
          place_id: string;
        };
        ComputedFields: never;
        Insert: {
          approved?: boolean;
          created_at?: string;
          id?: never;
          path: string;
          place_id: string;
        };
        Update: {
          approved?: boolean;
          created_at?: string;
          id?: never;
          path?: string;
          place_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "place_photos_place_id_fkey";
            columns: ["place_id"];
            isOneToOne: false;
            referencedRelation: "places";
            referencedColumns: ["id"];
          },
        ];
      };
      places: {
        Row: {
          address: string | null;
          brand_id: string;
          created_at: string;
          id: string;
          import_key: string | null;
          instagram: string | null;
          lat: number | null;
          lng: number | null;
          maps_url: string | null;
          neighborhood: string | null;
          slug: string;
          status: string;
          unit: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          address?: string | null;
          brand_id: string;
          created_at?: string;
          id?: string;
          import_key?: string | null;
          instagram?: string | null;
          lat?: number | null;
          lng?: number | null;
          maps_url?: string | null;
          neighborhood?: string | null;
          slug: string;
          status?: string;
          unit?: string | null;
          updated_at?: string;
        };
        Update: {
          address?: string | null;
          brand_id?: string;
          created_at?: string;
          id?: string;
          import_key?: string | null;
          instagram?: string | null;
          lat?: number | null;
          lng?: number | null;
          maps_url?: string | null;
          neighborhood?: string | null;
          slug?: string;
          status?: string;
          unit?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "places_brand_id_fkey";
            columns: ["brand_id"];
            isOneToOne: false;
            referencedRelation: "brands";
            referencedColumns: ["id"];
          },
        ];
      };
      review_tags: {
        Row: {
          kind: string;
          review_id: number;
          tag_id: number;
        };
        ComputedFields: never;
        Insert: {
          kind: string;
          review_id: number;
          tag_id: number;
        };
        Update: {
          kind?: string;
          review_id?: number;
          tag_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: "review_tags_review_id_fkey";
            columns: ["review_id"];
            isOneToOne: false;
            referencedRelation: "reviews";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "review_tags_tag_id_fkey";
            columns: ["tag_id"];
            isOneToOne: false;
            referencedRelation: "tags";
            referencedColumns: ["id"];
          },
        ];
      };
      reviews: {
        Row: {
          created_at: string;
          day: string;
          id: number;
          place_hash: string;
          place_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          day?: string;
          id?: never;
          place_hash: string;
          place_id: string;
        };
        Update: {
          created_at?: string;
          day?: string;
          id?: never;
          place_hash?: string;
          place_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reviews_place_id_fkey";
            columns: ["place_id"];
            isOneToOne: false;
            referencedRelation: "places";
            referencedColumns: ["id"];
          },
        ];
      };
      review_log: {
        Row: { created_at: string; id: number; net_hash: string };
        ComputedFields: never;
        Insert: { created_at?: string; id?: never; net_hash: string };
        Update: { created_at?: string; id?: never; net_hash?: string };
        Relationships: [];
      };
      submission_log: {
        Row: {
          created_at: string;
          id: number;
          net_hash: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: never;
          net_hash: string;
        };
        Update: {
          created_at?: string;
          id?: never;
          net_hash?: string;
        };
        Relationships: [];
      };
      tags: {
        Row: {
          active: boolean;
          id: number;
          kind: string;
          label: string;
          position: number;
          rejected: boolean;
          slug: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          id?: never;
          kind: string;
          label: string;
          position: number;
          rejected?: boolean;
          slug: string;
        };
        Update: {
          active?: boolean;
          id?: never;
          kind?: string;
          label?: string;
          position?: number;
          rejected?: boolean;
          slug?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      place_badges: {
        Args: Record<PropertyKey, never>;
        Returns: {
          badges: string[];
          improve: string[];
          liked_counts: Json;
          place_id: string;
        }[];
      };
      review_counts: {
        Args: never;
        Returns: {
          place_id: string;
          recent: number;
          reviews: number;
        }[];
      };
      photo_gate: {
        Args: { p_net_hash: string; p_place: string };
        Returns: string;
      };
      adopt_suggestion: {
        Args: { p_place: string; p_suggestion: number };
        Returns: undefined;
      };
      save_photo: {
        Args: { p_net_hash: string; p_path: string; p_place: string };
        Returns: string;
      };
      save_suggestion: {
        Args: {
          p_address: string;
          p_dishes?: Json;
          p_improve?: string[];
          p_liked?: string[];
          p_name: string;
          p_net_hash: string;
        };
        Returns: string;
      };
      save_review: {
        Args: {
          p_dishes?: Json;
          p_improve: string[];
          p_liked: string[];
          p_net_hash: string;
          p_place: string;
          p_place_hash: string;
        };
        Returns: string;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const;
