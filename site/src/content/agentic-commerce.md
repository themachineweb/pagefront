# Agentic commerce: what it means for your shop

## What agentic commerce is

Agentic commerce is shopping that an AI agent carries out for a person. The person says what they want. The agent finds products, reads what it can about each one, compares them, and then buys, or hands the person to the shop's checkout with the choice already made.

It runs today, inside the assistants people already use.

ChatGPT shows products with the ways to buy them, and ranks the merchants on availability, price, quality, and whether the merchant makes the product or primarily sells it. Google's AI Mode and Gemini sell inside Google's own pages for selected merchants, the shop remaining the seller of record. Microsoft Copilot completes the purchase inside the conversation. Perplexity's Instant Buy takes the payment through PayPal and leaves the order to the merchant to fulfil. Amazon's Buy for Me completes the checkout on a brand's own site, on the shopper's behalf, with the shopper's name, address and payment details.

A newer kind of agent belongs to the person. Meta's Muse, OpenAI's dots and Instinct are personal agents: each holds a person's preferences, carries out tasks across the apps and sites the person connects, and keeps working between conversations. Muse asks before it makes a purchase on the person's behalf; a dot shows the purchase for approval before it pays, through a wallet that keeps the card from the shop; Muse and Instinct check out with Shop Pay at the shops that offer it, Instinct at shops off Shopify as well. For a shop, the agent is the customer: it finds the product, decides and pays, and the person may never see the shop at all.

Behind these sit protocols the platforms have published so that an agent and a shop can talk without a custom integration each time: UCP, from Google and a group of large retailers; ACP, from OpenAI and Stripe; AP2 for the payment itself. They are defined at the end of this page.

## What an agentic storefront is

An agentic storefront is a shop presented to agents. A person sees a storefront as pages: pictures, a price, a button. An agent sees whatever a machine can read: a catalogue it can search, a product it can read field by field, a checkout it can call. A shop has an agentic storefront when an agent can do those three things with it.

The term covers two forms. The first is the shop's own site, made readable so that any agent can read it and buy from it. The second is a channel inside an assistant, where the shop's catalogue is sent to the platform and the purchase happens in the chat.

The second form is where the storefront is moving. When the assistant holds the catalogue, answers the questions and runs the checkout, the storefront is the assistant's, and the shop supplies it. The shopper buys without a visit to the shop's site: no page view, no session, no address of the shop's in the shopper's history. The zero-click sale that search engines began with their answer boxes is complete here, down to the payment.

Shopify sells one product of the second form under this name. Its Agentic Storefronts is a sales channel, on by default for eligible stores, that sends a shop's catalogue through Shopify Catalog to ChatGPT, to Google's AI Mode and Gemini, to Microsoft Copilot, to Meta's surfaces, and to personal agents that connect through Shop. Shops on other platforms reach the same assistants by other routes: Google Merchant Center for AI Mode and Gemini, PayPal or Stripe for Copilot, BigCommerce, Shopware and Wix for Perplexity. The term itself belongs to no one: it names a property of a shop, the way "online store" does.

## What the agent reads about you

Before an agent buys, it decides what to buy. It decides from what it has read, and it reads whatever it can get.

It reads your product page: the HTML, and the structured data inside it when there is any. A page is built for eyes. The agent works out from the layout which number is the price and which line is the size, and it guesses wherever the layout is ambiguous.

It reads a feed. Your platform or your feed provider sends your catalogue to the assistant, in the shape the assistant asked for, with the fields the assistant chose. What the feed cannot carry, the assistant never learns.

It reads copies: a marketplace's listing of your product, a comparison site's table, a feed provider's export, a retailer's page. Each copy was made at some moment, by someone else, for their own purposes.

It reads what others have written: reviews, forum threads, a blog's summary of your range.

Each of these is a version of your product. The first is yours, read by inference; the others were made by someone else. The assistants say how far they trust what they read. ChatGPT's own help page tells shoppers to confirm the final price, the availability and the return policy with the merchant.

## What changes for a shop

The shopper compares before visiting. The shortlist is made from what the agent read, and your page is reached, when it is reached at all, after the decision. What you wrote on the page to persuade is read by a machine looking for a number. Where the checkout runs in the chat, in Copilot, in Google's AI Mode, in Perplexity, the sale closes with no visit at all.

Your product is described in words you did not write. The assistant composes its answer from the versions it holds, and the answer is what the shopper sees.

You are ranked against competitors you did not choose, on criteria you do not see, and the ranking changes with the question.

A wrong price or a wrong stock level in one of the copies is your error to the shopper. The agent acted on it, and the shopper now wants the product at that price.

A product absent from the feeds is absent from the answer. A product whose page the agent could not read is, for that question, a product that does not exist.

Many shops answer this by adding an assistant to their own site: a chat window that helps a visitor choose. It helps the visitor who arrived. The shopper of agentic commerce starts in the assistant, in ChatGPT, in Copilot, in Muse, and the assistant decides which shops to read. An assistant on the webshop meets nobody who did not already find the webshop. The entry point has moved to the assistant, and the shop is read from there.

Anyone who has sold through a marketplace knows all of this. What is new is that it now covers your own site. The visitor who used to read your page is a machine reading on the shopper's behalf, and it reads your page the way it reads everyone else's.

## The words

**Agentic commerce.** Shopping that an AI agent carries out for a person: finding, comparing and buying.

**Agentic storefront.** A shop presented to agents: a catalogue they can search, products they can read, a checkout they can call. The shop's own site made readable, or a channel inside an assistant.

**UCP, the Universal Commerce Protocol.** An open standard for catalogue lookup, carts, checkout and orders between an agent and a business, co-developed by Google, Shopify, Etsy, Walmart, Target, Amazon, Microsoft, Meta and others.

**ACP, the Agentic Commerce Protocol.** OpenAI and Stripe's open standard for running a checkout and passing payment credentials between an agent and a business.

**AP2, the Agent Payments Protocol.** Google's open protocol for the payment itself, in which a signed mandate records what the shopper authorised.

**GEO, generative engine optimisation.** Shaping a site's text so that assistants cite it, as SEO shaped it so that search engines ranked it.
