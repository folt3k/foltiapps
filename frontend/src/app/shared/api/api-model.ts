/* tslint:disable */
/* eslint-disable */

export interface AccessTokenDto {
    accessToken: string;
    expiresIn: number;
}

export interface ApiErrorDto {
    message: string;
    status: number;
}

export interface CreateHomeBudgetPeriodDto {
    endDate: string;
    startDate: string;
}

export interface CreateNoteDto {
    content: { [index: string]: any };
    pinned: boolean;
    title: string;
}

export interface CurrentUserDto {
    email: string;
    family: FamilyDto;
    id: number;
    name: string;
}

export interface ExpenserItem {
    done: boolean;
    id: number;
    name: string;
    value: number;
}

export interface FamilyDto {
    id: number;
}

export interface GoogleLoginDto {
    credential: string;
}

export interface HomeBudgetItem {
    amount: number;
    category: HomeBudgetCategory;
    id: number;
    name: string;
    periodId: number;
    spentOn: Date;
}

export interface HomeBudgetPeriod {
    endDate: string;
    id: number;
    startDate: string;
}

export interface MoveNoteDto {
    index: number;
}

export interface MoveTodoSectionDto {
    index: number;
}

export interface MoveTodoTaskDto {
    index: number;
    sectionId: number;
}

export interface Note {
    content: { [index: string]: any };
    createdAt: Date;
    id: number;
    pinned: boolean;
    position: number;
    title: string;
    updatedAt: Date;
}

export interface NotesDto {
    others: Note[];
    pinned: Note[];
}

export interface ShoppingListItem {
    category: ShoppingCategory;
    done: boolean;
    id: number;
    name: string;
}

export interface TodoBoardDto {
    sections: TodoSection[];
    tasks: TodoTask[];
}

export interface TodoSection {
    id: number;
    name: string;
    position: number;
}

export interface TodoTask {
    done: boolean;
    id: number;
    name: string;
    position: number;
    sectionId: number;
}

export interface UpdateExpenserItemDoneStatusDto {
    isDone: boolean;
}

export interface UpdateNotePinnedDto {
    isPinned: boolean;
}

export interface UpdateShoppingListItemDoneStatusDto {
    isDone: boolean;
}

export interface UpdateTodoTaskDoneStatusDto {
    isDone: boolean;
}

export interface UpsertExpenserBudgetDto {
    value: number;
}

export interface UpsertExpenserItemDto {
    name: string;
    value: number;
}

export interface UpsertHomeBudgetItemDto {
    amount: number;
    category: HomeBudgetCategory;
    name: string;
}

export interface UpsertNoteDto {
    content: { [index: string]: any };
    title: string;
}

export interface UpsertShoppingListItemDto {
    name: string;
}

export interface UpsertTodoSectionDto {
    name: string;
}

export interface UpsertTodoTaskDto {
    name: string;
}

export enum HomeBudgetCategory {
    FIXED_COSTS = "FIXED_COSTS",
    ENTERTAINMENT = "ENTERTAINMENT",
    CULTURE_DEVELOPMENT = "CULTURE_DEVELOPMENT",
    UNEXPECTED = "UNEXPECTED",
}

export enum ShoppingCategory {
    BREAD = "BREAD",
    VEGETABLES_FRUITS = "VEGETABLES_FRUITS",
    SWEETS = "SWEETS",
    NUTS = "NUTS",
    DAIRY = "DAIRY",
    MEAT = "MEAT",
    BULK = "BULK",
    DRINKS = "DRINKS",
    CHEMICALS = "CHEMICALS",
    SPICES_LIQUIDS = "SPICES_LIQUIDS",
    OTHER = "OTHER",
}
