FROM python:3.12-slim
WORKDIR /app
COPY src /app/src
COPY brand /app/brand
COPY LICENSE LICENSE.AGPL-3.0 LICENSE.COMMERCIAL LICENSE-WELL.md /app/
ENV PYTHONPATH=/app/src
ENV PORT=8080
EXPOSE 8080
CMD ["python", "-m", "slid_llm.ide"]
