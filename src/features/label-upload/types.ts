export interface TrelloCard {
  id: string;
  name: string;
  desc: string;
  dateLastActivity?: string;
  idList?: string;
  customFieldData?: {
    addressText?: string;
    mail?: string;
    size?: string;
    weight?: string;
  };
}

export interface ExtractedCardData {
  cardId: string;
  cardName: string;
  Jméno: string;
  Příjmení: string;
  Rozměr: string;
  Telefon: string;
  mail: string;
  Váha: string;
  ulice: string;
  PSC: string;
  Dopravce: string;
  "výdejní místo": string;
  Firma: string;
  City: string;
  Country: string;
  "Pick up location": string;
  Dobírka: string;
  Size?: string;
  "Order number"?: string;
  Datum?: string;
}

export interface GraphState {
  cards: TrelloCard[];
  extractedData: ExtractedCardData[];
  error?: string;
  listIds?: string[];
}
