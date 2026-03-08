export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          display_name: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          email: string;
          display_name?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          display_name?: string | null;
          created_at?: string;
        };
      };
      transactions: {
        Row: {
          id: string;
          user_id: string;
          date: string;
          merchant: string;
          total_amount: number;
          payment_method: string | null;
          bank_reference: string | null;
          is_reconciled: boolean;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          date: string;
          merchant: string;
          total_amount: number;
          payment_method?: string | null;
          bank_reference?: string | null;
          is_reconciled?: boolean;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          date?: string;
          merchant?: string;
          total_amount?: number;
          payment_method?: string | null;
          bank_reference?: string | null;
          is_reconciled?: boolean;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      line_items: {
        Row: {
          id: string;
          transaction_id: string;
          description: string;
          amount: number;
          category: string;
          purchased_by_id: string | null;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          transaction_id: string;
          description: string;
          amount: number;
          category: string;
          purchased_by_id?: string | null;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          transaction_id?: string;
          description?: string;
          amount?: number;
          category?: string;
          purchased_by_id?: string | null;
          notes?: string | null;
          created_at?: string;
        };
      };
      categories: {
        Row: {
          id: string;
          name: string;
          is_custom: boolean;
          show_on_dashboard: boolean;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          is_custom?: boolean;
          show_on_dashboard?: boolean;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          is_custom?: boolean;
          show_on_dashboard?: boolean;
          created_by?: string | null;
          created_at?: string;
        };
      };
      receipts: {
        Row: {
          id: string;
          transaction_id: string;
          file_path: string;
          file_name: string;
          ocr_data: Json | null;
          uploaded_at: string;
        };
        Insert: {
          id?: string;
          transaction_id: string;
          file_path: string;
          file_name: string;
          ocr_data?: Json | null;
          uploaded_at?: string;
        };
        Update: {
          id?: string;
          transaction_id?: string;
          file_path?: string;
          file_name?: string;
          ocr_data?: Json | null;
          uploaded_at?: string;
        };
      };
    };
  };
}

export type User = Database["public"]["Tables"]["users"]["Row"];
export type Transaction = Database["public"]["Tables"]["transactions"]["Row"];
export type LineItem = Database["public"]["Tables"]["line_items"]["Row"];
export type Category = Database["public"]["Tables"]["categories"]["Row"];
export type Receipt = Database["public"]["Tables"]["receipts"]["Row"];
