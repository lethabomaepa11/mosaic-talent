"use client";

import { createContext } from "react";

export interface IUser {
  userId: number;
  accessToken: string;
  expireInSeconds: number;
}

export interface IRegisterInput {
  fullName?: string;
  name?: string;
  surname?: string;
  userName?: string;
  emailAddress: string;
  password: string;
}

export interface IAuthStateContext {
  isPending: boolean;
  isSuccess: boolean;
  isError: boolean;
  isAuthenticated: boolean;
  isSessionRestored: boolean;
  loginTimedOut?: boolean;
  user?: IUser;
}

export interface IAuthActionContext {
  login: (userNameOrEmailAddress: string, password: string) => Promise<void>;
  requestEmailCode: (email: string) => Promise<void>;
  verifyEmailCode: (email: string, code: string) => Promise<void>;
  getGithubLoginUrl: () => Promise<string>;
  register: (input: IRegisterInput) => Promise<void>;
  beginGithubConnection: (returnPath: string) => Promise<string>;
  logout: () => Promise<void>;
}

export const INITIAL_STATE: IAuthStateContext = {
  isPending: false,
  isSuccess: false,
  isError: false,
  isAuthenticated: false,
  isSessionRestored: false,
};

export const AuthStateContext = createContext<IAuthStateContext>(INITIAL_STATE);
export const AuthActionContext = createContext<IAuthActionContext>({
  login: async () => undefined,
  requestEmailCode: async () => undefined,
  verifyEmailCode: async () => undefined,
  getGithubLoginUrl: async () => "",
  register: async () => undefined,
  beginGithubConnection: async () => "",
  logout: async () => undefined,
});
