import { useCallback, useEffect, useRef, useState } from "react";

import {
  searchProducts,
  DiscoveryApiException,
} from "./discovery.api";

import type {
  DiscoveryRequest,
  DiscoveryResponse,
  DiscoveryMeta,
  DiscoverySearchState,
} from "./discovery.types";

interface DiscoveryError {
  code: string;
  message: string;
  retryAfterSeconds?: number;
}

export function useDiscovery() {
  const [status, setStatus] =
    useState<DiscoverySearchState>("IDLE");

  const [data, setData] =
    useState<DiscoveryResponse | null>(null);

  const [meta, setMeta] =
    useState<DiscoveryMeta | null>(null);

  const [error, setError] =
    useState<DiscoveryError | null>(null);

  const [lastRequest, setLastRequest] =
    useState<DiscoveryRequest | null>(null);

  const controllerRef =
    useRef<AbortController | null>(null);

  const requestIdRef = useRef(0);

  const search = useCallback(
    async (request: DiscoveryRequest): Promise<void> => {
      controllerRef.current?.abort();

      const requestId = ++requestIdRef.current;

      const controller = new AbortController();

      controllerRef.current = controller;

      const normalizedRequest = {
        ...request,
        query: request.query.trim(),
      };

      setLastRequest(normalizedRequest);
      setStatus("LOADING");
      setError(null);
      setData(null);
      setMeta(null);

      try {
        const result = await searchProducts(
          normalizedRequest,
          controller.signal
        );

        if (
          requestId !== requestIdRef.current ||
          controller.signal.aborted
        ) {
          return;
        }

        setData(result.data);
        setMeta(result.meta);

        if (result.data.status === "UNAVAILABLE") {
          setStatus("ERROR");

          setError({
            code: "PROVIDERS_UNAVAILABLE",
            message:
              "Product search providers are currently unavailable.",
          });

          return;
        }

        const hasResults =
          result.data.totalCandidates > 0 ||
          result.data.totalResults > 0;

        if (
          !hasResults &&
          result.data.status === "PARTIAL_SUCCESS"
        ) {
          setStatus("ERROR");

          setError({
            code: "PARTIAL_SEARCH_FAILURE",
            message:
              "Some search providers failed. Please try again later.",
          });

          return;
        }

        setStatus(hasResults ? "SUCCESS" : "EMPTY");
      } catch (caughtError: unknown) {
        if (
          requestId !== requestIdRef.current ||
          controller.signal.aborted
        ) {
          return;
        }

        if (caughtError instanceof DiscoveryApiException) {
          if (caughtError.code === "SEARCH_CANCELLED") {
            setStatus("IDLE");
            return;
          }

          setError({
            code: caughtError.code,
            message: caughtError.message,
            retryAfterSeconds:
              caughtError.retryAfterSeconds,
          });

          setStatus(
            caughtError.status === 429
              ? "RATE_LIMITED"
              : "ERROR"
          );

          return;
        }

        setError({
          code: "UNKNOWN_ERROR",
          message:
            "Something went wrong. Please try again.",
        });

        setStatus("ERROR");
      } finally {
        if (requestId === requestIdRef.current) {
          controllerRef.current = null;
        }
      }
    },
    []
  );

  const cancel = useCallback(() => {
    requestIdRef.current += 1;

    controllerRef.current?.abort();
    controllerRef.current = null;

    setStatus((currentStatus) =>
      currentStatus === "LOADING"
        ? "IDLE"
        : currentStatus
    );
  }, []);

  const reset = useCallback(() => {
    requestIdRef.current += 1;

    controllerRef.current?.abort();
    controllerRef.current = null;

    setStatus("IDLE");
    setData(null);
    setMeta(null);
    setError(null);
    setLastRequest(null);
  }, []);

  const retry = useCallback(async () => {
    if (lastRequest) {
      await search(lastRequest);
    }
  }, [lastRequest, search]);

  useEffect(() => {
    return () => {
      requestIdRef.current += 1;
      controllerRef.current?.abort();
      controllerRef.current = null;
    };
  }, []);

  return {
    status,
    data,
    meta,
    error,
    lastRequest,

    candidates: data?.candidates ?? [],
    providers: data?.providers ?? [],
    warnings: data?.warnings ?? [],

    isLoading: status === "LOADING",
    isSuccess: status === "SUCCESS",
    isEmpty: status === "EMPTY",
    isError: status === "ERROR",
    isRateLimited: status === "RATE_LIMITED",

    search,
    retry,
    cancel,
    reset,
  };
}