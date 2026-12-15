FROM python:3.12-slim
WORKDIR /app
COPY src /app/src
COPY static /app/static
COPY LICENSE LICENSE.AGPL-3.0 LICENSE.COMMERCIAL /app/
ENV PYTHONPATH=/app/src \
    PYTHONUNBUFFERED=1 \
    PORT=8080
RUN useradd --system --uid 10001 guide
USER guide
EXPOSE 8080
CMD ["python", "-m", "slid_llm.server"]
