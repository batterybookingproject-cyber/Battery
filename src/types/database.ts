// Generated from supabase/migrations by introspecting the live schema.
// Do not edit by hand — re-run the generator, or once the Supabase CLI is
// linked: supabase gen types typescript --linked > src/types/database.ts

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      addresses: {
        Row: {
          id: string;
          user_id: string;
          type: Database["public"]["Enums"]["address_type"];
          name: string;
          phone: string;
          line1: string;
          line2: string | null;
          city: string;
          state: string;
          pincode: string;
          country: string;
          is_default: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          type?: Database["public"]["Enums"]["address_type"];
          name: string;
          phone: string;
          line1: string;
          line2?: string | null;
          city: string;
          state: string;
          pincode: string;
          country?: string;
          is_default?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          type?: Database["public"]["Enums"]["address_type"];
          name?: string;
          phone?: string;
          line1?: string;
          line2?: string | null;
          city?: string;
          state?: string;
          pincode?: string;
          country?: string;
          is_default?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "addresses_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      audit_logs: {
        Row: {
          id: string;
          actor_id: string | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          old_value: Json | null;
          new_value: Json | null;
          ip_address: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          actor_id?: string | null;
          action: string;
          entity_type: string;
          entity_id?: string | null;
          old_value?: Json | null;
          new_value?: Json | null;
          ip_address?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          actor_id?: string | null;
          action?: string;
          entity_type?: string;
          entity_id?: string | null;
          old_value?: Json | null;
          new_value?: Json | null;
          ip_address?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      banners: {
        Row: {
          id: string;
          placement: Database["public"]["Enums"]["banner_placement"];
          image_url: string | null;
          heading: string | null;
          subheading: string | null;
          cta_text: string | null;
          cta_link: string | null;
          sort_order: number;
          is_active: boolean;
          starts_at: string | null;
          ends_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          placement: Database["public"]["Enums"]["banner_placement"];
          image_url?: string | null;
          heading?: string | null;
          subheading?: string | null;
          cta_text?: string | null;
          cta_link?: string | null;
          sort_order?: number;
          is_active?: boolean;
          starts_at?: string | null;
          ends_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          placement?: Database["public"]["Enums"]["banner_placement"];
          image_url?: string | null;
          heading?: string | null;
          subheading?: string | null;
          cta_text?: string | null;
          cta_link?: string | null;
          sort_order?: number;
          is_active?: boolean;
          starts_at?: string | null;
          ends_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      brands: {
        Row: {
          id: string;
          name: string;
          slug: string;
          logo_url: string | null;
          description: string | null;
          is_featured: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          logo_url?: string | null;
          description?: string | null;
          is_featured?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          logo_url?: string | null;
          description?: string | null;
          is_featured?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      cart_items: {
        Row: {
          id: string;
          cart_id: string;
          variant_id: string;
          quantity: number;
          unit_price: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          cart_id: string;
          variant_id: string;
          quantity: number;
          unit_price: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          cart_id?: string;
          variant_id?: string;
          quantity?: number;
          unit_price?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cart_items_cart_id_fkey";
            columns: ["cart_id"];
            isOneToOne: false;
            referencedRelation: "carts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cart_items_variant_id_fkey";
            columns: ["variant_id"];
            isOneToOne: false;
            referencedRelation: "product_variants";
            referencedColumns: ["id"];
          },
        ];
      };
      carts: {
        Row: {
          id: string;
          user_id: string | null;
          session_token: string | null;
          coupon_code: string | null;
          abandoned_email_sent_at: string | null;
          created_at: string;
          updated_at: string;
          exchange_old_battery: boolean;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          session_token?: string | null;
          coupon_code?: string | null;
          abandoned_email_sent_at?: string | null;
          created_at?: string;
          updated_at?: string;
          exchange_old_battery?: boolean;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          session_token?: string | null;
          coupon_code?: string | null;
          abandoned_email_sent_at?: string | null;
          created_at?: string;
          updated_at?: string;
          exchange_old_battery?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "carts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      categories: {
        Row: {
          id: string;
          parent_id: string | null;
          name: string;
          slug: string;
          description: string | null;
          image_url: string | null;
          sort_order: number;
          is_active: boolean;
          meta_title: string | null;
          meta_description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          parent_id?: string | null;
          name: string;
          slug: string;
          description?: string | null;
          image_url?: string | null;
          sort_order?: number;
          is_active?: boolean;
          meta_title?: string | null;
          meta_description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          parent_id?: string | null;
          name?: string;
          slug?: string;
          description?: string | null;
          image_url?: string | null;
          sort_order?: number;
          is_active?: boolean;
          meta_title?: string | null;
          meta_description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      cms_pages: {
        Row: {
          id: string;
          slug: string;
          title: string;
          content: string | null;
          meta_title: string | null;
          meta_description: string | null;
          is_published: boolean;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          title: string;
          content?: string | null;
          meta_title?: string | null;
          meta_description?: string | null;
          is_published?: boolean;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          title?: string;
          content?: string | null;
          meta_title?: string | null;
          meta_description?: string | null;
          is_published?: boolean;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cms_pages_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      coupon_redemptions: {
        Row: {
          id: string;
          coupon_id: string;
          order_id: string;
          user_id: string | null;
          discount_amount: number;
          redeemed_at: string;
        };
        Insert: {
          id?: string;
          coupon_id: string;
          order_id: string;
          user_id?: string | null;
          discount_amount: number;
          redeemed_at?: string;
        };
        Update: {
          id?: string;
          coupon_id?: string;
          order_id?: string;
          user_id?: string | null;
          discount_amount?: number;
          redeemed_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "coupon_redemptions_coupon_id_fkey";
            columns: ["coupon_id"];
            isOneToOne: false;
            referencedRelation: "coupons";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "coupon_redemptions_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "coupon_redemptions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      coupon_restrictions: {
        Row: {
          id: string;
          coupon_id: string;
          product_id: string | null;
          category_id: string | null;
        };
        Insert: {
          id?: string;
          coupon_id: string;
          product_id?: string | null;
          category_id?: string | null;
        };
        Update: {
          id?: string;
          coupon_id?: string;
          product_id?: string | null;
          category_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "coupon_restrictions_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "coupon_restrictions_coupon_id_fkey";
            columns: ["coupon_id"];
            isOneToOne: false;
            referencedRelation: "coupons";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "coupon_restrictions_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      coupons: {
        Row: {
          id: string;
          code: string;
          description: string | null;
          type: Database["public"]["Enums"]["coupon_type"];
          value: number;
          min_order_value: number;
          max_discount: number | null;
          usage_limit: number | null;
          per_user_limit: number | null;
          times_used: number;
          auto_apply: boolean;
          starts_at: string | null;
          ends_at: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          description?: string | null;
          type: Database["public"]["Enums"]["coupon_type"];
          value: number;
          min_order_value?: number;
          max_discount?: number | null;
          usage_limit?: number | null;
          per_user_limit?: number | null;
          times_used?: number;
          auto_apply?: boolean;
          starts_at?: string | null;
          ends_at?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          code?: string;
          description?: string | null;
          type?: Database["public"]["Enums"]["coupon_type"];
          value?: number;
          min_order_value?: number;
          max_discount?: number | null;
          usage_limit?: number | null;
          per_user_limit?: number | null;
          times_used?: number;
          auto_apply?: boolean;
          starts_at?: string | null;
          ends_at?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      cross_references: {
        Row: {
          id: string;
          product_id: string;
          reference_type: string;
          reference_part_number: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          reference_type: string;
          reference_part_number: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          reference_type?: string;
          reference_part_number?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cross_references_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      email_log: {
        Row: {
          id: string;
          to_email: string;
          template: string;
          subject: string;
          status: Database["public"]["Enums"]["email_status"];
          error: string | null;
          related_type: string | null;
          related_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          to_email: string;
          template: string;
          subject: string;
          status?: Database["public"]["Enums"]["email_status"];
          error?: string | null;
          related_type?: string | null;
          related_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          to_email?: string;
          template?: string;
          subject?: string;
          status?: Database["public"]["Enums"]["email_status"];
          error?: string | null;
          related_type?: string | null;
          related_id?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      enquiries: {
        Row: {
          id: string;
          name: string;
          email: string;
          phone: string | null;
          subject: string | null;
          message: string;
          status: Database["public"]["Enums"]["enquiry_status"];
          assigned_to: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          email: string;
          phone?: string | null;
          subject?: string | null;
          message: string;
          status?: Database["public"]["Enums"]["enquiry_status"];
          assigned_to?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          email?: string;
          phone?: string | null;
          subject?: string | null;
          message?: string;
          status?: Database["public"]["Enums"]["enquiry_status"];
          assigned_to?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "enquiries_assigned_to_fkey";
            columns: ["assigned_to"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      faqs: {
        Row: {
          id: string;
          category: string;
          question: string;
          answer: string;
          sort_order: number;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          category?: string;
          question: string;
          answer: string;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          category?: string;
          question?: string;
          answer?: string;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      inventory_movements: {
        Row: {
          id: string;
          variant_id: string;
          change_qty: number;
          reason: Database["public"]["Enums"]["movement_reason"];
          note: string | null;
          reference_id: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          variant_id: string;
          change_qty: number;
          reason: Database["public"]["Enums"]["movement_reason"];
          note?: string | null;
          reference_id?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          variant_id?: string;
          change_qty?: number;
          reason?: Database["public"]["Enums"]["movement_reason"];
          note?: string | null;
          reference_id?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "inventory_movements_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "inventory_movements_variant_id_fkey";
            columns: ["variant_id"];
            isOneToOne: false;
            referencedRelation: "product_variants";
            referencedColumns: ["id"];
          },
        ];
      };
      newsletter_subscribers: {
        Row: {
          id: string;
          email: string;
          is_subscribed: boolean;
          subscribed_at: string;
          unsubscribed_at: string | null;
        };
        Insert: {
          id?: string;
          email: string;
          is_subscribed?: boolean;
          subscribed_at?: string;
          unsubscribed_at?: string | null;
        };
        Update: {
          id?: string;
          email?: string;
          is_subscribed?: boolean;
          subscribed_at?: string;
          unsubscribed_at?: string | null;
        };
        Relationships: [];
      };
      order_items: {
        Row: {
          id: string;
          order_id: string;
          product_id: string | null;
          variant_id: string | null;
          title: string;
          sku: string;
          variant_name: string | null;
          unit_price: number;
          quantity: number;
          tax_rate: number;
          core_charge: number;
          line_total: number;
          warranty_months: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          product_id?: string | null;
          variant_id?: string | null;
          title: string;
          sku: string;
          variant_name?: string | null;
          unit_price: number;
          quantity: number;
          tax_rate?: number;
          core_charge?: number;
          line_total: number;
          warranty_months?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          product_id?: string | null;
          variant_id?: string | null;
          title?: string;
          sku?: string;
          variant_name?: string | null;
          unit_price?: number;
          quantity?: number;
          tax_rate?: number;
          core_charge?: number;
          line_total?: number;
          warranty_months?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_variant_id_fkey";
            columns: ["variant_id"];
            isOneToOne: false;
            referencedRelation: "product_variants";
            referencedColumns: ["id"];
          },
        ];
      };
      order_status_history: {
        Row: {
          id: string;
          order_id: string;
          from_status: Database["public"]["Enums"]["order_status"] | null;
          to_status: Database["public"]["Enums"]["order_status"];
          note: string | null;
          changed_by: string | null;
          changed_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          from_status?: Database["public"]["Enums"]["order_status"] | null;
          to_status: Database["public"]["Enums"]["order_status"];
          note?: string | null;
          changed_by?: string | null;
          changed_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          from_status?: Database["public"]["Enums"]["order_status"] | null;
          to_status?: Database["public"]["Enums"]["order_status"];
          note?: string | null;
          changed_by?: string | null;
          changed_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "order_status_history_changed_by_fkey";
            columns: ["changed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_status_history_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      otp_codes: {
        Row: {
          phone: string;
          code: string;
          expires_at: string;
          attempts: number;
          created_at: string;
        };
        Insert: {
          phone: string;
          code: string;
          expires_at: string;
          attempts?: number;
          created_at?: string;
        };
        Update: {
          phone?: string;
          code?: string;
          expires_at?: string;
          attempts?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      orders: {
        Row: {
          id: string;
          order_number: string;
          user_id: string | null;
          email: string;
          phone: string | null;
          gst_number: string | null;
          status: Database["public"]["Enums"]["order_status"];
          payment_status: Database["public"]["Enums"]["payment_status"];
          payment_method: Database["public"]["Enums"]["payment_method"] | null;
          shipping_address: Json;
          billing_address: Json | null;
          subtotal: number;
          discount_total: number;
          shipping_total: number;
          tax_total: number;
          grand_total: number;
          coupon_code: string | null;
          customer_note: string | null;
          internal_note: string | null;
          placed_at: string | null;
          created_at: string;
          updated_at: string;
          exchange_old_battery: boolean;
          installation_slot: Json | null;
        };
        Insert: {
          id?: string;
          order_number?: string;
          user_id?: string | null;
          email: string;
          phone?: string | null;
          gst_number?: string | null;
          status?: Database["public"]["Enums"]["order_status"];
          payment_status?: Database["public"]["Enums"]["payment_status"];
          payment_method?: Database["public"]["Enums"]["payment_method"] | null;
          shipping_address: Json;
          billing_address?: Json | null;
          subtotal?: number;
          discount_total?: number;
          shipping_total?: number;
          tax_total?: number;
          grand_total?: number;
          coupon_code?: string | null;
          customer_note?: string | null;
          internal_note?: string | null;
          placed_at?: string | null;
          created_at?: string;
          updated_at?: string;
          exchange_old_battery?: boolean;
          installation_slot?: Json | null;
        };
        Update: {
          id?: string;
          order_number?: string;
          user_id?: string | null;
          email?: string;
          phone?: string | null;
          gst_number?: string | null;
          status?: Database["public"]["Enums"]["order_status"];
          payment_status?: Database["public"]["Enums"]["payment_status"];
          payment_method?: Database["public"]["Enums"]["payment_method"] | null;
          shipping_address?: Json;
          billing_address?: Json | null;
          subtotal?: number;
          discount_total?: number;
          shipping_total?: number;
          tax_total?: number;
          grand_total?: number;
          coupon_code?: string | null;
          customer_note?: string | null;
          internal_note?: string | null;
          placed_at?: string | null;
          created_at?: string;
          updated_at?: string;
          exchange_old_battery?: boolean;
          installation_slot?: Json | null;
        };
        Relationships: [
          {
            foreignKeyName: "orders_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      payments: {
        Row: {
          id: string;
          order_id: string;
          gateway: string;
          gateway_order_id: string | null;
          gateway_payment_id: string | null;
          gateway_signature: string | null;
          amount: number;
          status: Database["public"]["Enums"]["payment_status"];
          raw_response: Json | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          gateway: string;
          gateway_order_id?: string | null;
          gateway_payment_id?: string | null;
          gateway_signature?: string | null;
          amount: number;
          status?: Database["public"]["Enums"]["payment_status"];
          raw_response?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          gateway?: string;
          gateway_order_id?: string | null;
          gateway_payment_id?: string | null;
          gateway_signature?: string | null;
          amount?: number;
          status?: Database["public"]["Enums"]["payment_status"];
          raw_response?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "payments_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      product_documents: {
        Row: {
          id: string;
          product_id: string;
          title: string;
          file_url: string;
          file_type: Database["public"]["Enums"]["document_type"];
          created_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          title: string;
          file_url: string;
          file_type?: Database["public"]["Enums"]["document_type"];
          created_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          title?: string;
          file_url?: string;
          file_type?: Database["public"]["Enums"]["document_type"];
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "product_documents_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      product_fitment: {
        Row: {
          product_id: string;
          vehicle_id: string;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          product_id: string;
          vehicle_id: string;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          product_id?: string;
          vehicle_id?: string;
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "product_fitment_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "product_fitment_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "vehicles";
            referencedColumns: ["id"];
          },
        ];
      };
      product_images: {
        Row: {
          id: string;
          product_id: string;
          url: string;
          alt_text: string;
          sort_order: number;
          is_primary: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          url: string;
          alt_text?: string;
          sort_order?: number;
          is_primary?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          url?: string;
          alt_text?: string;
          sort_order?: number;
          is_primary?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: true;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      product_specifications: {
        Row: {
          id: string;
          product_id: string;
          spec_key: string;
          spec_value: string;
          spec_unit: string | null;
          display_order: number;
          is_filterable: boolean;
        };
        Insert: {
          id?: string;
          product_id: string;
          spec_key: string;
          spec_value: string;
          spec_unit?: string | null;
          display_order?: number;
          is_filterable?: boolean;
        };
        Update: {
          id?: string;
          product_id?: string;
          spec_key?: string;
          spec_value?: string;
          spec_unit?: string | null;
          display_order?: number;
          is_filterable?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "product_specifications_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      product_variants: {
        Row: {
          id: string;
          product_id: string;
          variant_name: string;
          sku: string;
          price: number;
          compare_at_price: number | null;
          stock_quantity: number;
          low_stock_threshold: number;
          image_url: string | null;
          is_default: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          variant_name: string;
          sku: string;
          price: number;
          compare_at_price?: number | null;
          stock_quantity?: number;
          low_stock_threshold?: number;
          image_url?: string | null;
          is_default?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          variant_name?: string;
          sku?: string;
          price?: number;
          compare_at_price?: number | null;
          stock_quantity?: number;
          low_stock_threshold?: number;
          image_url?: string | null;
          is_default?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: true;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      products: {
        Row: {
          id: string;
          title: string;
          slug: string;
          sku: string;
          description: string | null;
          short_description: string | null;
          brand_id: string | null;
          category_id: string | null;
          tax_class_id: string | null;
          price: number;
          compare_at_price: number | null;
          cost: number | null;
          weight_kg: number | null;
          length_mm: number | null;
          width_mm: number | null;
          height_mm: number | null;
          is_hazmat: boolean;
          core_charge: number;
          warranty_months: string;
          status: Database["public"]["Enums"]["product_status"];
          is_featured: boolean;
          meta_title: string | null;
          meta_description: string | null;
          published_at: string | null;
          created_at: string;
          updated_at: string;
          search_vector: unknown | null;
          tone: Database["public"]["Enums"]["product_tone"];
          badge: string | null;
        };
        Insert: {
          id?: string;
          title: string;
          slug: string;
          sku: string;
          description?: string | null;
          short_description?: string | null;
          brand_id?: string | null;
          category_id?: string | null;
          tax_class_id?: string | null;
          price: number;
          compare_at_price?: number | null;
          cost?: number | null;
          weight_kg?: number | null;
          length_mm?: number | null;
          width_mm?: number | null;
          height_mm?: number | null;
          is_hazmat?: boolean;
          core_charge?: number;
          warranty_months?: string;
          status?: Database["public"]["Enums"]["product_status"];
          is_featured?: boolean;
          meta_title?: string | null;
          meta_description?: string | null;
          published_at?: string | null;
          created_at?: string;
          updated_at?: string;
          tone?: Database["public"]["Enums"]["product_tone"];
          badge?: string | null;
        };
        Update: {
          id?: string;
          title?: string;
          slug?: string;
          sku?: string;
          description?: string | null;
          short_description?: string | null;
          brand_id?: string | null;
          category_id?: string | null;
          tax_class_id?: string | null;
          price?: number;
          compare_at_price?: number | null;
          cost?: number | null;
          weight_kg?: number | null;
          length_mm?: number | null;
          width_mm?: number | null;
          height_mm?: number | null;
          is_hazmat?: boolean;
          core_charge?: number;
          warranty_months?: string;
          status?: Database["public"]["Enums"]["product_status"];
          is_featured?: boolean;
          meta_title?: string | null;
          meta_description?: string | null;
          published_at?: string | null;
          created_at?: string;
          updated_at?: string;
          tone?: Database["public"]["Enums"]["product_tone"];
          badge?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "products_brand_id_fkey";
            columns: ["brand_id"];
            isOneToOne: false;
            referencedRelation: "brands";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "products_tax_class_id_fkey";
            columns: ["tax_class_id"];
            isOneToOne: false;
            referencedRelation: "tax_classes";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          phone: string | null;
          role: Database["public"]["Enums"]["user_role"];
          status: Database["public"]["Enums"]["user_status"];
          gst_number: string | null;
          marketing_opt_in: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          phone?: string | null;
          role?: Database["public"]["Enums"]["user_role"];
          status?: Database["public"]["Enums"]["user_status"];
          gst_number?: string | null;
          marketing_opt_in?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string | null;
          phone?: string | null;
          role?: Database["public"]["Enums"]["user_role"];
          status?: Database["public"]["Enums"]["user_status"];
          gst_number?: string | null;
          marketing_opt_in?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_id_fkey";
            columns: ["id"];
            isOneToOne: true;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      rate_limits: {
        Row: {
          bucket: string;
          window_start: string;
          hits: number;
        };
        Insert: {
          bucket: string;
          window_start: string;
          hits?: number;
        };
        Update: {
          bucket?: string;
          window_start?: string;
          hits?: number;
        };
        Relationships: [];
      };
      refunds: {
        Row: {
          id: string;
          order_id: string;
          payment_id: string | null;
          amount: number;
          reason: string | null;
          status: Database["public"]["Enums"]["refund_status"];
          gateway_refund_id: string | null;
          processed_by: string | null;
          processed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          payment_id?: string | null;
          amount: number;
          reason?: string | null;
          status?: Database["public"]["Enums"]["refund_status"];
          gateway_refund_id?: string | null;
          processed_by?: string | null;
          processed_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          payment_id?: string | null;
          amount?: number;
          reason?: string | null;
          status?: Database["public"]["Enums"]["refund_status"];
          gateway_refund_id?: string | null;
          processed_by?: string | null;
          processed_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "refunds_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "refunds_payment_id_fkey";
            columns: ["payment_id"];
            isOneToOne: false;
            referencedRelation: "payments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "refunds_processed_by_fkey";
            columns: ["processed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      returns: {
        Row: {
          id: string;
          order_id: string;
          order_item_id: string | null;
          user_id: string | null;
          reason: string;
          status: Database["public"]["Enums"]["return_status"];
          resolution: string | null;
          refund_id: string | null;
          restock: boolean;
          requested_at: string;
          resolved_at: string | null;
        };
        Insert: {
          id?: string;
          order_id: string;
          order_item_id?: string | null;
          user_id?: string | null;
          reason: string;
          status?: Database["public"]["Enums"]["return_status"];
          resolution?: string | null;
          refund_id?: string | null;
          restock?: boolean;
          requested_at?: string;
          resolved_at?: string | null;
        };
        Update: {
          id?: string;
          order_id?: string;
          order_item_id?: string | null;
          user_id?: string | null;
          reason?: string;
          status?: Database["public"]["Enums"]["return_status"];
          resolution?: string | null;
          refund_id?: string | null;
          restock?: boolean;
          requested_at?: string;
          resolved_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "returns_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "returns_order_item_id_fkey";
            columns: ["order_item_id"];
            isOneToOne: false;
            referencedRelation: "order_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "returns_refund_id_fkey";
            columns: ["refund_id"];
            isOneToOne: false;
            referencedRelation: "refunds";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "returns_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      reviews: {
        Row: {
          id: string;
          product_id: string;
          user_id: string | null;
          order_id: string | null;
          rating: number;
          title: string | null;
          body: string | null;
          status: Database["public"]["Enums"]["review_status"];
          is_verified_purchase: boolean;
          staff_reply: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          user_id?: string | null;
          order_id?: string | null;
          rating: number;
          title?: string | null;
          body?: string | null;
          status?: Database["public"]["Enums"]["review_status"];
          is_verified_purchase?: boolean;
          staff_reply?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          user_id?: string | null;
          order_id?: string | null;
          rating?: number;
          title?: string | null;
          body?: string | null;
          status?: Database["public"]["Enums"]["review_status"];
          is_verified_purchase?: boolean;
          staff_reply?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reviews_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      shipments: {
        Row: {
          id: string;
          order_id: string;
          courier_name: string;
          awb_number: string | null;
          tracking_url: string | null;
          shipped_at: string | null;
          delivered_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          courier_name: string;
          awb_number?: string | null;
          tracking_url?: string | null;
          shipped_at?: string | null;
          delivered_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          courier_name?: string;
          awb_number?: string | null;
          tracking_url?: string | null;
          shipped_at?: string | null;
          delivered_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "shipments_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      shipping_rates: {
        Row: {
          id: string;
          zone_id: string;
          name: string;
          kind: Database["public"]["Enums"]["shipping_rate_kind"];
          amount: number;
          min_weight_kg: number | null;
          max_weight_kg: number | null;
          free_above_value: number | null;
          hazmat_surcharge: number;
          delivery_estimate: string | null;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          zone_id: string;
          name: string;
          kind?: Database["public"]["Enums"]["shipping_rate_kind"];
          amount?: number;
          min_weight_kg?: number | null;
          max_weight_kg?: number | null;
          free_above_value?: number | null;
          hazmat_surcharge?: number;
          delivery_estimate?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          zone_id?: string;
          name?: string;
          kind?: Database["public"]["Enums"]["shipping_rate_kind"];
          amount?: number;
          min_weight_kg?: number | null;
          max_weight_kg?: number | null;
          free_above_value?: number | null;
          hazmat_surcharge?: number;
          delivery_estimate?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "shipping_rates_zone_id_fkey";
            columns: ["zone_id"];
            isOneToOne: false;
            referencedRelation: "shipping_zones";
            referencedColumns: ["id"];
          },
        ];
      };
      shipping_zones: {
        Row: {
          id: string;
          name: string;
          country: string;
          states: string[];
          pincodes: string[];
          is_active: boolean;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          country?: string;
          states?: string[];
          pincodes?: string[];
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          country?: string;
          states?: string[];
          pincodes?: string[];
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      stock_notifications: {
        Row: {
          id: string;
          variant_id: string;
          email: string;
          user_id: string | null;
          notified_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          variant_id: string;
          email: string;
          user_id?: string | null;
          notified_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          variant_id?: string;
          email?: string;
          user_id?: string | null;
          notified_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "stock_notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "stock_notifications_variant_id_fkey";
            columns: ["variant_id"];
            isOneToOne: false;
            referencedRelation: "product_variants";
            referencedColumns: ["id"];
          },
        ];
      };
      store_settings: {
        Row: {
          key: string;
          value: Json;
          updated_by: string | null;
          updated_at: string;
        };
        Insert: {
          key: string;
          value: Json;
          updated_by?: string | null;
          updated_at?: string;
        };
        Update: {
          key?: string;
          value?: Json;
          updated_by?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "store_settings_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      tax_classes: {
        Row: {
          id: string;
          name: string;
          hsn_code: string | null;
          rate_percent: number;
          is_inclusive: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          hsn_code?: string | null;
          rate_percent: number;
          is_inclusive?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          hsn_code?: string | null;
          rate_percent?: number;
          is_inclusive?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      vehicles: {
        Row: {
          id: string;
          vehicle_type: Database["public"]["Enums"]["vehicle_type"];
          make: string;
          model: string;
          variant: string | null;
          year_from: number | null;
          year_to: number | null;
          fitment_group: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          vehicle_type: Database["public"]["Enums"]["vehicle_type"];
          make: string;
          model: string;
          variant?: string | null;
          year_from?: number | null;
          year_to?: number | null;
          fitment_group: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          vehicle_type?: Database["public"]["Enums"]["vehicle_type"];
          make?: string;
          model?: string;
          variant?: string | null;
          year_from?: number | null;
          year_to?: number | null;
          fitment_group?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      warranty_registrations: {
        Row: {
          id: string;
          user_id: string;
          order_item_id: string;
          serial_number: string | null;
          registered_at: string;
          expires_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          order_item_id: string;
          serial_number?: string | null;
          registered_at?: string;
          expires_at: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          order_item_id?: string;
          serial_number?: string | null;
          registered_at?: string;
          expires_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "warranty_registrations_order_item_id_fkey";
            columns: ["order_item_id"];
            isOneToOne: true;
            referencedRelation: "order_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "warranty_registrations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      webhook_events: {
        Row: {
          id: string;
          provider: string;
          event_id: string;
          event_type: string;
          payload: Json | null;
          processed_at: string;
        };
        Insert: {
          id?: string;
          provider: string;
          event_id: string;
          event_type: string;
          payload?: Json | null;
          processed_at?: string;
        };
        Update: {
          id?: string;
          provider?: string;
          event_id?: string;
          event_type?: string;
          payload?: Json | null;
          processed_at?: string;
        };
        Relationships: [];
      };
      wishlists: {
        Row: {
          id: string;
          user_id: string;
          product_id: string;
          added_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          product_id: string;
          added_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          product_id?: string;
          added_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "wishlists_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "wishlists_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      can_edit_catalogue: { Args: Record<string, never>; Returns: boolean };
      can_process_orders: { Args: Record<string, never>; Returns: boolean };
      check_rate_limit: { Args: { p_bucket?: string; p_max_hits?: number; p_window_seconds?: number }; Returns: boolean };
      confirm_order_payment: { Args: { p_order_id?: string; p_gateway?: string; p_gateway_payment_id?: string; p_amount?: number }; Returns: boolean };
      current_user_role: { Args: Record<string, never>; Returns: Database["public"]["Enums"]["user_role"] };
      fail_order_payment: { Args: { p_order_id?: string; p_reason?: string }; Returns: undefined };
      has_role: { Args: { allowed?: Database["public"]["Enums"]["user_role"][] }; Returns: boolean };
      import_fitment_vehicles: { Args: { p_rows: Json }; Returns: number };
      is_admin: { Args: Record<string, never>; Returns: boolean };
      is_staff: { Args: Record<string, never>; Returns: boolean };
      is_super_admin: { Args: Record<string, never>; Returns: boolean };
      prune_rate_limits: { Args: Record<string, never>; Returns: number };
    };
    Enums: {
      address_type: "shipping" | "billing";
      banner_placement: "home_hero" | "home_promo" | "category" | "checkout";
      coupon_type: "percentage" | "fixed" | "free_shipping";
      document_type: "datasheet" | "manual" | "warranty_card";
      email_status: "sent" | "failed" | "skipped";
      enquiry_status: "new" | "in_progress" | "handled" | "closed";
      movement_reason: "initial" | "purchase" | "sale" | "adjustment" | "return" | "damage";
      order_status: "pending" | "confirmed" | "packed" | "shipped" | "delivered" | "cancelled";
      payment_method: "upi" | "card" | "netbanking" | "wallet" | "emi" | "cod";
      payment_status: "pending" | "paid" | "failed" | "refunded" | "partially_refunded";
      product_status: "draft" | "active" | "archived";
      product_tone: "olive" | "blue" | "orange" | "violet" | "teal" | "yellow";
      refund_status: "pending" | "processing" | "completed" | "failed";
      return_status: "requested" | "approved" | "rejected" | "received" | "refunded";
      review_status: "pending" | "approved" | "rejected";
      shipping_rate_kind: "flat" | "weight_slab" | "free_above";
      user_role: "customer" | "support" | "order_processor" | "catalogue_editor" | "manager" | "super_admin";
      user_status: "active" | "blocked";
      vehicle_type: "car" | "two_wheeler" | "inverter" | "solar" | "commercial" | "marine";
    };
  };
};

// Convenience aliases
export type Tables<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];
export type TablesInsert<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Update"];
export type Enums<T extends keyof Database["public"]["Enums"]> = Database["public"]["Enums"][T];
