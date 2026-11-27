export interface UserDto {
  id: number;
  name: string;
  email: string;
  dataCadastro: string;
  isAdmin: boolean;
  mustChangePassword: boolean;
}

export interface LoginRequest {
  EmailOrName: string;
  Password: string;
}

export interface SignupRequest {
  Name: string;
  Email: string;
  Senha: string;
}

export interface UpdateProfileRequest { Name: string; Email: string; Senha?: string; SenhaAtual?: string; }

export interface CardDto {
  id: number;
  name: string;
  type: string;
  description: string;
  imageUrl?: string | null;
  archetype?: string | null;
  rarity?: string | null;
  attack?: number | null;
  defense?: number | null;
  level?: number | null;
  attribute?: string | null;
  monsterRace?: string | null;
}

export type DeckSection = "Main" | "Extra" | "Side";

export interface DeckCardDto {
  cardId: number;
  name: string;
  imageUrl?: string | null;
  quantity: number;
  section: DeckSection;
}

export interface DeckDto {
  id: number;
  name: string;
  createdAt: string;
  cardCount: number;
  minimumCardCount: number;
  maximumCardCount: number;
  isValid: boolean;
  cards: DeckCardDto[];
}
