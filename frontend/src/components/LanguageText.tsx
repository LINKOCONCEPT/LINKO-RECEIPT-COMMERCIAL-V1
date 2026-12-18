"use client";
import React from "react";

const PIDGIN: Record<string, string> = {
  "Today's sales": "Today Market", "Today Sales": "Today Market", "Customers": "My Customers", "Settings": "Set Am",
  "Make Receipt": "Make Receipt", "Start a sale": "Start sale", "Add Customer": "Add Person", "Add": "Add",
  "Customer details": "Customer details", "Customer name": "Customer name", "Customer phone": "Customer phone",
  "What are you selling?": "Wetin you dey sell?", "Services": "Services", "Products": "Products", "Other": "Other",
  "Work and professional services": "Work wey you do for people", "Goods and physical items": "Goods wey you sell", "Any other transaction": "Any other sale",
  "Open Receipt Book": "Open Receipt Book", "Find, review and share previous receipts": "Find, check and share old receipts",
  "Daily summary": "Today summary", "Business details": "Business details", "Save settings": "Save settings", "Business name": "Business name",
  "Business phone number": "Business phone number", "Currency": "Money type", "Receipt Book": "Receipt Book", "Search customers": "Find customers",
  "Search receipt number or customer": "Find receipt or customer", "Add payment": "Add payment", "Save payment": "Save payment", "Payment method": "How dem pay",
  "Amount received": "Money wey dem pay", "Outstanding balance": "Money wey remain", "Balance due": "Money wey remain", "Total": "Total Money", "Subtotal": "Subtotal",
  "Discount": "Discount", "Amount paid": "Money wey dem pay", "Paid": "Paid", "Status": "Status", "Payment status": "Payment status",
  "Create receipt": "Make receipt", "Receipt preview": "Receipt preview", "Preview receipt": "Preview receipt", "Preview": "Preview",
  "Generate Receipt": "Generate Receipt", "Print receipt": "Print receipt", "Print": "Print Am", "Share WhatsApp": "Share WhatsApp",
  "Share receipt via WhatsApp": "Share receipt for WhatsApp", "Homepage": "Home", "Back to homepage": "Go back Home", "Return to homepage": "Go back Home",
  "No customers saved yet": "You never save customer", "No sales recorded today": "No sale today", "Your receipt book is empty": "Receipt book empty",
  "Saved Offline": "E Don Save, No Network", "Back Online, Synced": "Network don come, e don sync", "Save and prepare receipt": "Save and prepare receipt",
  "Payment summary": "Payment summary", "Items or services": "Items or services", "Add another line": "Add another line", "Balance due date": "Date money go due",
  "Optional": "Optional", "Customer": "Customer", "Description": "Description", "Qty": "Qty", "Price": "Price", "Amount": "Amount",
  "Clear records. Better business.": "Clear records. Better business.",
  "Check the item descriptions, quantities and amounts before saving. A saved receipt is added to your Receipt Book.":
    "Check items, quantity and money before saving. Saved receipt go enter Receipt Book.",
};

function translateNode(node: React.ReactNode, lang: "en" | "pidgin"): React.ReactNode {
  if (lang !== "pidgin") return node;

  if (typeof node === "string") {
    const trimmed = node.trim();
    const translated = PIDGIN[trimmed];
    return translated ? node.replace(trimmed, translated) : node;
  }

  if (Array.isArray(node)) {
    return React.Children.map(node, (child) => translateNode(child, lang));
  }

  if (React.isValidElement(node)) {
    const element = node as React.ReactElement<{
      children?: React.ReactNode;
      placeholder?: string;
      title?: string;
      "aria-label"?: string;
    }>;
    const props = { ...element.props };
    const attrs = ["placeholder", "title", "aria-label"] as const;
    for (const attr of attrs) {
      const value = props[attr];
      if (lang === "pidgin" && typeof value === "string" && PIDGIN[value]) {
        props[attr] = PIDGIN[value];
      }
    }
    if (element.props.children === undefined) return React.cloneElement(element, props);
    return React.cloneElement(element, {
      ...props,
      children: translateNode(element.props.children, lang),
    });
  }

  return node;
}

export default function LanguageText({
  lang,
  children,
}: {
  lang: "en" | "pidgin";
  children: React.ReactNode;
}) {
  return <>{React.Children.map(children, (child) => translateNode(child, lang))}</>;
}