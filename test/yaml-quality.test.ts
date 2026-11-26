import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

import {
  createValidationReport,
  validateRepository,
} from "../scripts/lib/yaml-quality.ts";

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(testDirectory, "..");
const execFileAsync = promisify(execFile);

async function createFixtureRepository() {
  const fixtureRoot = await mkdtemp(path.join(tmpdir(), "qa-yaml-ci-lab-"));

  await cp(
    path.join(projectRoot, "examples"),
    path.join(fixtureRoot, "examples"),
    {
      recursive: true,
    },
  );
  await cp(path.join(projectRoot, "k8s"), path.join(fixtureRoot, "k8s"), {
    recursive: true,
  });
  await cp(
    path.join(projectRoot, "schemas"),
    path.join(fixtureRoot, "schemas"),
    {
      recursive: true,
    },
  );

  return fixtureRoot;
}

async function withFixture(run: (fixtureRoot: string) => Promise<void>) {
  const fixtureRoot = await createFixtureRepository();

  try {
    await run(fixtureRoot);
  } finally {
    await rm(fixtureRoot, { recursive: true, force: true });
  }
}

test("validates every repository YAML file and registered contracts", async () => {
  const result = await validateRepository(projectRoot);

  assert.equal(result.errors.length, 0);
  assert(
    result.files.some((file) =>
      file.endsWith("accessibility-audit-policy.yaml"),
    ),
  );
  assert(
    result.files.some((file) => file.endsWith("api-deprecation-policy.yaml")),
  );
  assert(
    result.files.some((file) => file.endsWith("backup-recovery-policy.yaml")),
  );
  assert(result.files.some((file) => file.endsWith("qa-test-plan.yaml")));
  assert(
    result.files.some((file) => file.endsWith("api-regression-test-plan.yaml")),
  );
  assert(
    result.files.some((file) =>
      file.endsWith("deployment-approval-policy.yaml"),
    ),
  );
  assert(
    result.files.some((file) =>
      file.endsWith("deployment-rollback-policy.yaml"),
    ),
  );
  assert(
    result.files.some((file) =>
      file.endsWith("deployment-verification-policy.yaml"),
    ),
  );
  assert(
    result.files.some((file) => file.endsWith("dependency-update-policy.yaml")),
  );
  assert(
    result.files.some((file) => file.endsWith("browser-coverage-matrix.yaml")),
  );
  assert(
    result.files.some((file) =>
      file.endsWith("capacity-validation-policy.yaml"),
    ),
  );
  assert(
    result.files.some((file) => file.endsWith("canary-release-policy.yaml")),
  );
  assert(
    result.files.some((file) =>
      file.endsWith("change-failure-rate-policy.yaml"),
    ),
  );
  assert(
    result.files.some((file) =>
      file.endsWith("configuration-change-policy.yaml"),
    ),
  );
  assert(
    result.files.some((file) => file.endsWith("contract-test-policy.yaml")),
  );
  assert(
    result.files.some((file) => file.endsWith("defect-triage-policy.yaml")),
  );
  assert(
    result.files.some((file) => file.endsWith("data-migration-policy.yaml")),
  );
  assert(
    result.files.some((file) => file.endsWith("database-failover-policy.yaml")),
  );
  assert(result.files.some((file) => file.endsWith("environment-matrix.yaml")));
  assert(result.files.some((file) => file.endsWith("flaky-test-policy.yaml")));
  assert(
    result.files.some((file) => file.endsWith("feature-flag-policy.yaml")),
  );
  assert(
    result.files.some((file) => file.endsWith("hotfix-validation-policy.yaml")),
  );
  assert(
    result.files.some((file) => file.endsWith("incident-review-policy.yaml")),
  );
  assert(
    result.files.some((file) => file.endsWith("load-shedding-policy.yaml")),
  );
  assert(
    result.files.some((file) =>
      file.endsWith("maintenance-window-policy.yaml"),
    ),
  );
  assert(
    result.files.some((file) => file.endsWith("notification-policy.yaml")),
  );
  assert(
    result.files.some((file) =>
      file.endsWith("observability-alert-policy.yaml"),
    ),
  );
  assert(
    result.files.some((file) =>
      file.endsWith("performance-budget-policy.yaml"),
    ),
  );
  assert(result.files.some((file) => file.endsWith("pipeline-stages.yaml")));
  assert(
    result.files.some((file) =>
      file.endsWith("post-release-monitoring-policy.yaml"),
    ),
  );
  assert(result.files.some((file) => file.endsWith("quality-gate.yaml")));
  assert(
    result.files.some((file) =>
      file.endsWith("release-communication-policy.yaml"),
    ),
  );
  assert(
    result.files.some((file) => file.endsWith("release-decision-policy.yaml")),
  );
  assert(
    result.files.some((file) => file.endsWith("release-freeze-policy.yaml")),
  );
  assert(
    result.files.some((file) =>
      file.endsWith("release-risk-assessment-policy.yaml"),
    ),
  );
  assert(
    result.files.some((file) =>
      file.endsWith("rollback-readiness-policy.yaml"),
    ),
  );
  assert(
    result.files.some((file) => file.endsWith("security-scan-policy.yaml")),
  );
  assert(
    result.files.some((file) =>
      file.endsWith("service-level-objective-policy.yaml"),
    ),
  );
  assert(
    result.files.some((file) =>
      file.endsWith("test-data-retention-policy.yaml"),
    ),
  );
  assert(result.files.some((file) => file.endsWith("test-report-policy.yaml")));
  assert(result.files.some((file) => file.endsWith("smoke-test-job.yaml")));
  assert(result.files.some((file) => file.endsWith("regression-cronjob.yaml")));
});

test("excludes generated YAML while validating nested source files", async () => {
  await withFixture(async (fixtureRoot) => {
    for (const directory of [
      ".git",
      "node_modules",
      "coverage",
      "test-results",
    ]) {
      for (const parent of [fixtureRoot, path.join(fixtureRoot, "nested")]) {
        const ignored = path.join(parent, directory, "deep");
        await mkdir(ignored, { recursive: true });
        await writeFile(path.join(ignored, "broken.yaml"), "invalid: [\n");
      }
    }
    const source = path.join(fixtureRoot, "nested", "source.YML");
    await writeFile(source, "invalid: [\n");
    const result = await validateRepository(fixtureRoot);
    assert(result.files.includes(source));
    assert(result.files.every((file) => !file.endsWith("broken.yaml")));
    assert.equal(result.errors.length, 1);
    assert.match(result.errors[0]!, /^nested\/source\.YML:/);
    const report = createValidationReport(result, fixtureRoot);
    assert.deepEqual(report.errorFiles, ["nested/source.YML"]);
    assert.equal(report.summary.filesPassed, result.files.length - 1);
  });
});

test("creates a portable validation report", async () => {
  const result = await validateRepository(projectRoot);
  const report = createValidationReport(result, projectRoot);

  assert.equal(report.version, 1);
  assert.equal(report.status, "passed");
  assert.deepEqual(report.summary, {
    filesChecked: result.files.length,
    filesPassed: result.files.length,
    errors: 0,
    filesWithErrors: 0,
    contractFilesChecked: result.contractFiles.length,
  });
  assert(result.contractFiles.includes("examples/quality-gate.yaml"));
  assert.deepEqual(report.contractFiles, result.contractFiles);
  assert(report.files.includes("examples/api-regression-test-plan.yaml"));
  assert(report.files.every((file) => !path.isAbsolute(file)));
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.errorFiles, []);
});

test("lists the files that produced validation errors in the report", async () => {
  await withFixture(async (fixtureRoot) => {
    await writeFile(
      path.join(fixtureRoot, "broken.yaml"),
      "suite: smoke\n  invalid: indentation\n",
    );

    const result = await validateRepository(fixtureRoot);
    const report = createValidationReport(result, fixtureRoot);

    assert.equal(report.summary.filesWithErrors, 1);
    assert.equal(report.summary.filesPassed, result.files.length - 1);
    assert.equal(
      report.summary.contractFilesChecked,
      result.contractFiles.length,
    );
    assert.deepEqual(report.errorFiles, ["broken.yaml"]);
    assert.deepEqual(report.contractFiles, result.contractFiles);
  });
});

test("sorts contract-covered files in validation reports", () => {
  const report = createValidationReport(
    {
      files: [],
      errors: [],
      contractFiles: ["examples/z-policy.yaml", "examples/a-policy.yaml"],
    },
    projectRoot,
  );

  assert.deepEqual(report.contractFiles, [
    "examples/a-policy.yaml",
    "examples/z-policy.yaml",
  ]);
});

test("preserves colons in error file paths and counts each file once", () => {
  const report = createValidationReport(
    {
      files: [
        path.join(projectRoot, "release.yaml"),
        path.join(projectRoot, "release.yaml:next.yaml"),
        path.join(projectRoot, "valid.yaml"),
      ],
      errors: [
        "release.yaml:next.yaml:2:1: Map keys must be unique",
        "release.yaml:next.yaml: YAML document root must be an object",
      ],
      contractFiles: [],
    },
    projectRoot,
  );

  assert.deepEqual(report.errorFiles, ["release.yaml:next.yaml"]);
  assert.equal(report.summary.filesWithErrors, 1);
  assert.equal(report.summary.filesPassed, 2);
  assert.equal(report.summary.errors, 2);
});

test("prints contract coverage in the validation CLI summary", async () => {
  const { stdout } = await execFileAsync(process.execPath, [
    path.join(projectRoot, "scripts", "validate-yaml.ts"),
  ]);

  const result = await validateRepository(projectRoot);

  assert.match(
    stdout,
    new RegExp(
      `YAML quality gate passed for ${result.files.length} files; ${result.contractFiles.length} contract-covered files checked\\.`,
    ),
  );
});

test("rejects unknown validation CLI options", async () => {
  await assert.rejects(
    execFileAsync(process.execPath, [
      path.join(projectRoot, "scripts", "validate-yaml.ts"),
      "--reports",
    ]),
    (error) => {
      assert(
        error instanceof Error &&
          "stderr" in error &&
          typeof error.stderr === "string",
      );
      assert.match(error.stderr, /Unknown option: --reports/);
      return true;
    },
  );
});

test("prints validation CLI usage for option errors", async () => {
  await assert.rejects(
    execFileAsync(process.execPath, [
      path.join(projectRoot, "scripts", "validate-yaml.ts"),
      "--reports",
    ]),
    (error) => {
      assert(
        error instanceof Error &&
          "stderr" in error &&
          typeof error.stderr === "string",
      );
      assert("code" in error);
      assert.equal(error.code, 1);
      assert.match(error.stderr, /^Unknown option: --reports/);
      assert.match(
        error.stderr,
        /Usage: npm run validate -- \[--report <path>\]/,
      );
      assert.doesNotMatch(error.stderr, /at readCliOptions/);
      return true;
    },
  );
});

test("rejects empty extra CLI arguments before writing a report", async () => {
  const reportDirectory = await mkdtemp(path.join(tmpdir(), "qa-cli-report-"));
  const reportPath = path.join(reportDirectory, "report.json");

  try {
    for (const arguments_ of [
      ["--help", "", "--unknown"],
      ["--report", reportPath, "", "--unknown"],
    ]) {
      await assert.rejects(
        execFileAsync(process.execPath, [
          path.join(projectRoot, "scripts", "validate-yaml.ts"),
          ...arguments_,
        ]),
        (error) => {
          assert(
            error instanceof Error &&
              "stderr" in error &&
              typeof error.stderr === "string",
          );
          assert("code" in error);
          assert.equal(error.code, 1);
          assert.match(error.stderr, /^Unexpected argument:/);
          assert.match(error.stderr, /Usage: npm run validate/);
          return true;
        },
      );
    }

    await assert.rejects(readFile(reportPath), { code: "ENOENT" });
  } finally {
    await rm(reportDirectory, { recursive: true, force: true });
  }
});

test("rejects non-JSON report paths without overwriting them", async () => {
  const reportDirectory = await mkdtemp(path.join(tmpdir(), "qa-cli-report-"));
  const reportPath = path.join(reportDirectory, "quality-gate.yaml");
  const originalSource = "suite: smoke\n";

  try {
    await writeFile(reportPath, originalSource);

    await assert.rejects(
      execFileAsync(process.execPath, [
        path.join(projectRoot, "scripts", "validate-yaml.ts"),
        "--report",
        reportPath,
      ]),
      (error) => {
        assert(
          error instanceof Error &&
            "stderr" in error &&
            typeof error.stderr === "string",
        );
        assert("code" in error);
        assert.equal(error.code, 1);
        assert.match(error.stderr, /^--report requires a \.json file path/);
        assert.match(error.stderr, /Usage: npm run validate/);
        return true;
      },
    );

    assert.equal(await readFile(reportPath, "utf8"), originalSource);
  } finally {
    await rm(reportDirectory, { recursive: true, force: true });
  }
});

test("rejects a trailing separator on the report path", async () => {
  const reportDirectory = await mkdtemp(path.join(tmpdir(), "qa-cli-report-"));
  const reportPath = path.join(reportDirectory, "report.json");

  try {
    await writeFile(reportPath, "{}\n");
    await assert.rejects(
      execFileAsync(process.execPath, [
        path.join(projectRoot, "scripts", "validate-yaml.ts"),
        "--report",
        reportPath + path.sep,
      ]),
      (error: unknown) => {
        assert(error instanceof Error && "code" in error && "stderr" in error);
        assert.equal(error.code, 1);
        assert.match(
          String(error.stderr),
          /^--report requires a \.json file path/,
        );
        return true;
      },
    );
    assert.equal(await readFile(reportPath, "utf8"), "{}\n");
  } finally {
    await rm(reportDirectory, { recursive: true, force: true });
  }
});

test("reports output write failures without an uncaught stack trace", async () => {
  const reportDirectory = await mkdtemp(path.join(tmpdir(), "qa-cli-output-"));
  const reportPath = path.join(reportDirectory, "report.json");

  try {
    await mkdir(reportPath);

    await assert.rejects(
      execFileAsync(process.execPath, [
        path.join(projectRoot, "scripts", "validate-yaml.ts"),
        "--report",
        reportPath,
      ]),
      (error) => {
        assert(
          error instanceof Error &&
            "stderr" in error &&
            typeof error.stderr === "string",
        );
        assert("code" in error);
        assert.equal(error.code, 1);
        assert.match(error.stderr, /^Failed to write validation report to /);
        assert(error.stderr.includes(reportPath));
        assert.doesNotMatch(error.stderr, /\n\s+at /);
        assert("stdout" in error && typeof error.stdout === "string");
        assert.doesNotMatch(
          error.stdout,
          /report written|quality gate passed/i,
        );
        return true;
      },
    );
  } finally {
    await rm(reportDirectory, { recursive: true, force: true });
  }
});

test("reports YAML errors even when the JSON report cannot be written", async () => {
  await withFixture(async (fixtureRoot) => {
    const reportPath = path.join(fixtureRoot, "report.json");
    await mkdir(reportPath);
    await writeFile(path.join(fixtureRoot, "broken.yaml"), "suite: [\n");
    await cp(
      path.join(projectRoot, "scripts"),
      path.join(fixtureRoot, "scripts"),
      { recursive: true },
    );
    await symlink(
      path.join(projectRoot, "node_modules"),
      path.join(fixtureRoot, "node_modules"),
      "junction",
    );

    await assert.rejects(
      execFileAsync(process.execPath, [
        path.join(fixtureRoot, "scripts", "validate-yaml.ts"),
        "--report",
        reportPath,
      ]),
      (error: unknown) => {
        assert(error instanceof Error && "code" in error && "stderr" in error);
        assert.equal(error.code, 1);
        assert.equal(typeof error.stderr, "string");
        const stderr = String(error.stderr);
        assert.match(stderr, /Failed to write validation report/);
        assert.match(stderr, /YAML quality gate failed/);
        assert.match(stderr, /broken\.yaml:/);
        return true;
      },
    );
  });
});

test("reports missing schemas without an uncaught stack trace", async () => {
  await withFixture(async (fixtureRoot) => {
    await rm(path.join(fixtureRoot, "schemas", "quality-gate.schema.json"));
    await cp(
      path.join(projectRoot, "scripts"),
      path.join(fixtureRoot, "scripts"),
      { recursive: true },
    );
    await symlink(
      path.join(projectRoot, "node_modules"),
      path.join(fixtureRoot, "node_modules"),
      "junction",
    );
    await assert.rejects(
      execFileAsync(process.execPath, [
        path.join(fixtureRoot, "scripts", "validate-yaml.ts"),
      ]),
      (error: unknown) => {
        assert(error instanceof Error && "code" in error && "stderr" in error);
        assert.equal(error.code, 1);
        const stderr = String(error.stderr);
        assert.match(stderr, /^Failed to validate repository: /);
        assert.match(stderr, /quality-gate\.schema\.json/);
        assert.doesNotMatch(stderr, /\n\s+at /);
        return true;
      },
    );
  });
});

for (const [name, schema, diagnostic] of [
  ["malformed JSON", "{", /JSON/],
  ["invalid schema", '{"type":"not-a-type"}', /schema is invalid/],
] as const) {
  test(`identifies the schema file for ${name} failures`, async () => {
    await withFixture(async (fixtureRoot) => {
      await writeFile(
        path.join(fixtureRoot, "schemas", "quality-gate.schema.json"),
        schema,
      );
      await cp(
        path.join(projectRoot, "scripts"),
        path.join(fixtureRoot, "scripts"),
        { recursive: true },
      );
      await symlink(
        path.join(projectRoot, "node_modules"),
        path.join(fixtureRoot, "node_modules"),
        "junction",
      );
      await assert.rejects(
        execFileAsync(process.execPath, [
          path.join(fixtureRoot, "scripts", "validate-yaml.ts"),
        ]),
        (error: unknown) => {
          assert(
            error instanceof Error && "code" in error && "stderr" in error,
          );
          assert.equal(error.code, 1);
          const stderr = String(error.stderr);
          assert.match(stderr, /^Failed to validate repository: /);
          assert.match(stderr, /schemas\/quality-gate\.schema\.json/);
          assert.match(stderr, diagnostic);
          assert.doesNotMatch(stderr, /\n\s+at /);
          return true;
        },
      );
    });
  });
}

test("names unexpected contract properties at root and nested paths", async () => {
  await withFixture(async (fixtureRoot) => {
    const file = path.join(fixtureRoot, "examples", "qa-test-plan.yaml");
    const source = await readFile(file, "utf8");
    await writeFile(
      file,
      source
        .replace("version: 1", "version: 1\nunexpectedRoot: true")
        .replaceAll(
          "    expected:",
          "    unexpectedNested: true\n    expected:",
        ),
    );

    const result = await validateRepository(fixtureRoot);
    assert.deepEqual(result.errors, [
      'examples/qa-test-plan.yaml: qa-test-plan contract / must NOT have additional properties ("unexpectedRoot")',
      'examples/qa-test-plan.yaml: qa-test-plan contract /tests/0 must NOT have additional properties ("unexpectedNested")',
      'examples/qa-test-plan.yaml: qa-test-plan contract /tests/1 must NOT have additional properties ("unexpectedNested")',
    ]);
    const report = createValidationReport(result, fixtureRoot);
    assert.deepEqual(report.errors, result.errors);
    assert.deepEqual(report.errorFiles, ["examples/qa-test-plan.yaml"]);
    assert.equal(report.summary.filesWithErrors, 1);
  });
});

test("prints validation CLI help", async () => {
  const { stdout } = await execFileAsync(process.execPath, [
    path.join(projectRoot, "scripts", "validate-yaml.ts"),
    "--help",
  ]);

  assert.match(stdout, /Usage: npm run validate -- \[--report <path>\]/);
  assert.match(stdout, /--report <path>\s+Write a JSON validation report\./);
  assert.match(stdout, /--help\s+Show this help message\./);
});

test("rejects invalid UTF-8 while accepting Unicode YAML", async () => {
  await withFixture(async (fixtureRoot) => {
    await writeFile(
      path.join(fixtureRoot, "invalid-encoding.yaml"),
      Buffer.concat([
        Buffer.from("suite: "),
        Buffer.from([0xff]),
        Buffer.from("\n"),
      ]),
    );
    await writeFile(
      path.join(fixtureRoot, "unicode.yaml"),
      'suite: регрессия\nlabel: "✓"\n',
    );

    const result = await validateRepository(fixtureRoot);

    assert.deepEqual(result.errors, [
      "invalid-encoding.yaml: YAML source must be valid UTF-8",
    ]);
    assert(result.files.includes(path.join(fixtureRoot, "unicode.yaml")));
    const report = createValidationReport(result, fixtureRoot);
    assert.deepEqual(report.errorFiles, ["invalid-encoding.yaml"]);
    assert.equal(report.summary.filesPassed, result.files.length - 1);
  });
});

test("rejects malformed UTF-8 sequences in repository validation reports", async () => {
  await withFixture(async (fixtureRoot) => {
    const invalidSequences = [
      ["continuation", [0x80]],
      ["overlong", [0xc0, 0xaf]],
      ["surrogate", [0xed, 0xa0, 0x80]],
      ["truncated", [0xe2, 0x82]],
    ] as const;

    for (const [name, bytes] of invalidSequences) {
      await writeFile(
        path.join(fixtureRoot, `${name}.yaml`),
        Buffer.concat([
          Buffer.from('suite: "'),
          Buffer.from(bytes),
          Buffer.from('"\n'),
        ]),
      );
    }

    const result = await validateRepository(fixtureRoot);
    const report = createValidationReport(result, fixtureRoot);

    assert.deepEqual(
      report.errorFiles,
      invalidSequences.map(([name]) => `${name}.yaml`),
    );
    assert.equal(report.summary.errors, invalidSequences.length);
    assert.equal(report.summary.filesWithErrors, invalidSequences.length);
    assert.equal(
      report.summary.filesPassed,
      result.files.length - invalidSequences.length,
    );
    assert(
      result.errors.every((error) =>
        error.endsWith("YAML source must be valid UTF-8"),
      ),
    );
  });
});

test("accepts a UTF-8 BOM, supplementary characters and a literal replacement character", async () => {
  await withFixture(async (fixtureRoot) => {
    await writeFile(
      path.join(fixtureRoot, "unicode-bom.yaml"),
      '\uFEFFsuite: "🚀 regression"\nlabel: "\uFFFD"\n',
    );

    const result = await validateRepository(fixtureRoot);

    assert.deepEqual(result.errors, []);
    assert(result.files.includes(path.join(fixtureRoot, "unicode-bom.yaml")));
  });
});

test("reports YAML syntax errors with the repository path", async () => {
  await withFixture(async (fixtureRoot) => {
    await writeFile(
      path.join(fixtureRoot, "broken.yaml"),
      "suite: smoke\n  invalid: indentation\n",
    );

    const result = await validateRepository(fixtureRoot);

    assert(result.errors.some((error) => error.startsWith("broken.yaml:")));
  });
});

test("counts malformed registered YAML in contract coverage", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(fixtureRoot, "examples", "quality-gate.yaml");
    await writeFile(policyPath, "name: release\n  invalid: indentation\n");

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some((error) =>
        error.startsWith("examples/quality-gate.yaml:"),
      ),
    );
    assert(result.contractFiles.includes("examples/quality-gate.yaml"));
  });
});

test("rejects duplicate mapping keys", async () => {
  await withFixture(async (fixtureRoot) => {
    await writeFile(
      path.join(fixtureRoot, "duplicate.yaml"),
      "suite: smoke\nsuite: regression\n",
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("duplicate.yaml") &&
          error.includes("Map keys must be unique"),
      ),
    );
  });
});

test("rejects scalar keys that collide after conversion to object properties", async () => {
  await withFixture(async (fixtureRoot) => {
    for (const [name, source] of [
      ["number", '1: first\n"1": second\n'],
      ["boolean", 'true: first\n"true": second\n'],
      ["null", 'null: first\n"": second\n'],
      ["nested", 'settings:\n  0x1: first\n  "1": second\n'],
    ] as const) {
      await writeFile(path.join(fixtureRoot, `${name}.yaml`), source);
    }

    const result = await validateRepository(fixtureRoot);

    assert.equal(result.errors.length, 4);
    for (const name of ["number", "boolean", "null", "nested"]) {
      assert(
        result.errors.some(
          (error) =>
            error.startsWith(`${name}.yaml:`) &&
            error.includes("Map keys must be unique"),
        ),
      );
    }
  });
});

test("allows null and the literal null string as distinct mapping keys", async () => {
  await withFixture(async (fixtureRoot) => {
    await writeFile(
      path.join(fixtureRoot, "distinct-null-keys.yaml"),
      'null: first\n"null": second\n',
    );

    const result = await validateRepository(fixtureRoot);

    assert.deepEqual(result.errors, []);
  });
});

test("rejects collection and alias mapping keys before object conversion", async () => {
  await withFixture(async (fixtureRoot) => {
    for (const [name, source] of [
      ["sequence-key", '? [a, b]\n: first\n"[ a, b ]": second\n'],
      ["mapping-key", '? { a: b }\n: first\n"{ a: b }": second\n'],
      ["alias-key", "anchor: &key suite\n? *key\n: first\nsuite: second\n"],
      ["nested-key", "settings:\n  ? [a, b]\n  : first\n"],
    ] as const) {
      await writeFile(path.join(fixtureRoot, `${name}.yaml`), source);
    }

    const result = await validateRepository(fixtureRoot);
    const report = createValidationReport(result, fixtureRoot);

    assert.deepEqual(report.errorFiles, [
      "alias-key.yaml",
      "mapping-key.yaml",
      "nested-key.yaml",
      "sequence-key.yaml",
    ]);
    assert.equal(result.errors.length, 4);
    assert(
      result.errors.every((error) =>
        error.endsWith(
          "YAML mapping keys must be scalar values, not collections or aliases",
        ),
      ),
    );
  });
});

test("continues to accept aliases in mapping values", async () => {
  await withFixture(async (fixtureRoot) => {
    await writeFile(
      path.join(fixtureRoot, "alias-values.yaml"),
      "defaults: &defaults { suite: smoke }\nsettings: *defaults\n",
    );

    const result = await validateRepository(fixtureRoot);

    assert.deepEqual(result.errors, []);
  });
});

test("rejects unresolved YAML tags", async () => {
  await withFixture(async (fixtureRoot) => {
    await writeFile(
      path.join(fixtureRoot, "custom-tag.yaml"),
      "suite: !custom smoke\n",
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.startsWith("custom-tag.yaml:") &&
          error.includes("Unresolved tag: !custom"),
      ),
    );
  });
});

test("reports excessive YAML aliases without crashing validation", async () => {
  await withFixture(async (fixtureRoot) => {
    const aliases = Array.from({ length: 51 }, () => "  - *value").join("\n");
    await writeFile(
      path.join(fixtureRoot, "excessive-aliases.yaml"),
      `anchor: &value [one, two]\naliases:\n${aliases}\n`,
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.startsWith("excessive-aliases.yaml:") &&
          error.includes("Excessive alias count"),
      ),
    );
  });
});

test("rejects empty YAML documents", async () => {
  await withFixture(async (fixtureRoot) => {
    await writeFile(path.join(fixtureRoot, "empty.yaml"), "---\n");

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.includes("empty.yaml: YAML document must not be empty"),
    );
  });
});

test("rejects YAML documents whose root is not an object", async () => {
  await withFixture(async (fixtureRoot) => {
    await writeFile(path.join(fixtureRoot, "scalar.yaml"), "smoke\n");

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.includes(
        "scalar.yaml: YAML document root must be an object",
      ),
    );
  });
});

test("rejects tagged YAML roots that do not produce plain objects", async () => {
  await withFixture(async (fixtureRoot) => {
    for (const [name, source] of [
      ["set", "!!set { smoke: null }\n"],
      ["timestamp", "!!timestamp 2026-10-28\n"],
      ["binary", "!!binary c21va2U=\n"],
      ["mapping", "!!map { suite: smoke }\n"],
    ] as const) {
      await writeFile(path.join(fixtureRoot, `${name}.yaml`), source);
    }

    const result = await validateRepository(fixtureRoot);

    assert.deepEqual(result.errors, [
      "binary.yaml: YAML document root must be an object",
      "set.yaml: YAML document root must be an object",
      "timestamp.yaml: YAML document root must be an object",
    ]);
  });
});

test("rejects example files without a registered contract", async () => {
  await withFixture(async (fixtureRoot) => {
    await writeFile(
      path.join(fixtureRoot, "examples", "unregistered-policy.yaml"),
      "version: 1\n",
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.includes(
        "examples/unregistered-policy.yaml: no contract is registered",
      ),
    );
  });
});

test("rejects a QA test plan that violates its contract", async () => {
  await withFixture(async (fixtureRoot) => {
    const testPlanPath = path.join(
      fixtureRoot,
      "examples",
      "qa-test-plan.yaml",
    );
    const source = await readFile(testPlanPath, "utf8");
    await writeFile(testPlanPath, source.replace(/^    expected:.*$/m, ""));

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("qa-test-plan contract") &&
          error.includes("required property 'expected'"),
      ),
    );
  });
});

test("applies the QA contract to every named test plan", async () => {
  await withFixture(async (fixtureRoot) => {
    const testPlanPath = path.join(
      fixtureRoot,
      "examples",
      "api-regression-test-plan.yaml",
    );
    const source = await readFile(testPlanPath, "utf8");
    await writeFile(testPlanPath, source.replace("priority: critical", ""));

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("api-regression-test-plan.yaml") &&
          error.includes("required property 'priority'"),
      ),
    );
  });
});

test("rejects accessibility audits without keyboard coverage", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "accessibility-audit-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(
      policyPath,
      source.replace("name: keyboard-navigation", "name: color-contrast"),
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("accessibility-audit-policy contract") &&
          error.includes("must contain at least 1 valid item"),
      ),
    );
  });
});

test("rejects API deprecation without enough notice", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "api-deprecation-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(
      policyPath,
      source.replace("minimumNoticeDays: 90", "minimumNoticeDays: 30"),
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("api-deprecation-policy contract") &&
          error.includes("must be >= 90"),
      ),
    );
  });
});

test("rejects unencrypted backups", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "backup-recovery-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(
      policyPath,
      source.replace("encryptionRequired: true", "encryptionRequired: false"),
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("backup-recovery-policy contract") &&
          error.includes("must be equal to constant"),
      ),
    );
  });
});

test("rejects an environment matrix without a base URL", async () => {
  await withFixture(async (fixtureRoot) => {
    const matrixPath = path.join(
      fixtureRoot,
      "examples",
      "environment-matrix.yaml",
    );
    const source = await readFile(matrixPath, "utf8");
    await writeFile(matrixPath, source.replace("name: BASE_URL", "name: URL"));

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("environment-matrix contract") &&
          error.includes("must contain at least 1 valid item"),
      ),
    );
  });
});

test("rejects browser coverage without WebKit", async () => {
  await withFixture(async (fixtureRoot) => {
    const matrixPath = path.join(
      fixtureRoot,
      "examples",
      "browser-coverage-matrix.yaml",
    );
    const source = await readFile(matrixPath, "utf8");
    await writeFile(
      matrixPath,
      source.replace("name: webkit", "name: firefox"),
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("browser-coverage-matrix contract") &&
          error.includes("must contain at least 1 valid item"),
      ),
    );
  });
});

test("rejects capacity plans without enough headroom", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "capacity-validation-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(
      policyPath,
      source.replace(
        "minimumHeadroomPercent: 30",
        "minimumHeadroomPercent: 15",
      ),
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("capacity-validation-policy contract") &&
          error.includes("must be >= 30"),
      ),
    );
  });
});

test("rejects canary releases without a 50 percent step", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "canary-release-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(
      policyPath,
      source.replace("percentage: 50", "percentage: 25"),
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("canary-release-policy contract") &&
          error.includes("must contain at least 1 valid item"),
      ),
    );
  });
});

test("rejects change failure rate targets above ten percent", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "change-failure-rate-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(
      policyPath,
      source.replace("targetPercent: 10", "targetPercent: 15"),
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("change-failure-rate-policy contract") &&
          error.includes("must be <= 10"),
      ),
    );
  });
});

test("rejects configuration changes without automatic rollback", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "configuration-change-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(
      policyPath,
      source.replace(
        "automaticRollbackRequired: true",
        "automaticRollbackRequired: false",
      ),
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("configuration-change-policy contract") &&
          error.includes("must be equal to constant"),
      ),
    );
  });
});

test("rejects contract tests without event schemas", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "contract-test-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(
      policyPath,
      source.replace("type: event-schema", "type: consumer-provider"),
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("contract-test-policy contract") &&
          error.includes("must contain at least 1 valid item"),
      ),
    );
  });
});

test("rejects critical defect triage with slow response", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "defect-triage-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(
      policyPath,
      source.replace("responseHours: 2", "responseHours: 8"),
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("defect-triage-policy contract") &&
          error.includes("must be <= 4"),
      ),
    );
  });
});

test("rejects data migrations without a backup", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "data-migration-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(
      policyPath,
      source.replace("backupRequired: true", "backupRequired: false"),
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("data-migration-policy contract") &&
          error.includes("must be equal to constant"),
      ),
    );
  });
});

test("rejects database failover without automatic recovery", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "database-failover-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(
      policyPath,
      source.replace("automaticRequired: true", "automaticRequired: false"),
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("database-failover-policy contract") &&
          error.includes("must be equal to constant"),
      ),
    );
  });
});

test("rejects production deployment without enough approvals", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "deployment-approval-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(
      policyPath,
      source.replace("minimumApprovals: 2", "minimumApprovals: 1"),
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("deployment-approval-policy contract") &&
          error.includes("must be >= 2"),
      ),
    );
  });
});

test("rejects deployment rollback without automatic recovery", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "deployment-rollback-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(
      policyPath,
      source.replace("automatic: true", "automatic: false"),
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("deployment-rollback-policy contract") &&
          error.includes("must be equal to constant"),
      ),
    );
  });
});

test("rejects deployment verification without automatic rollback", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "deployment-verification-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(
      policyPath,
      source.replace("automaticOnFailure: true", "automaticOnFailure: false"),
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("deployment-verification-policy contract") &&
          error.includes("must be equal to constant"),
      ),
    );
  });
});

test("rejects dependency updates that allow critical vulnerabilities", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "dependency-update-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(
      policyPath,
      source.replace(
        "blockCriticalVulnerabilities: true",
        "blockCriticalVulnerabilities: false",
      ),
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("dependency-update-policy contract") &&
          error.includes("must be equal to constant"),
      ),
    );
  });
});

test("rejects expired flaky-test quarantine windows", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "flaky-test-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(policyPath, source.replace("maxDays: 14", "maxDays: 45"));

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("flaky-test-policy contract") &&
          error.includes("must be <= 30"),
      ),
    );
  });
});

test("rejects feature flags without a kill switch", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "feature-flag-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(
      policyPath,
      source.replace("killSwitch: true", "killSwitch: false"),
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("feature-flag-policy contract") &&
          error.includes("must be equal to constant"),
      ),
    );
  });
});

test("rejects hotfix validation without rollback checks", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "hotfix-validation-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(
      policyPath,
      source.replace("name: rollback-check", "name: smoke"),
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("hotfix-validation-policy contract") &&
          error.includes("must contain at least 1 valid item"),
      ),
    );
  });
});

test("rejects incident reviews without root-cause sections", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "incident-review-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(
      policyPath,
      source.replace("name: root-cause", "name: timeline"),
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("incident-review-policy contract") &&
          error.includes("must contain at least 1 valid item"),
      ),
    );
  });
});

test("rejects load shedding without automatic protection", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "load-shedding-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(
      policyPath,
      source.replace("automaticRequired: true", "automaticRequired: false"),
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("load-shedding-policy contract") &&
          error.includes("must be equal to constant"),
      ),
    );
  });
});

test("rejects rollback readiness without a verified command", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "rollback-readiness-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(
      policyPath,
      source.replace(
        "rollbackCommandVerified: true",
        "rollbackCommandVerified: false",
      ),
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("rollback-readiness-policy contract") &&
          error.includes("must be equal to constant"),
      ),
    );
  });
});

test("rejects maintenance windows without a change freeze", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "maintenance-window-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(
      policyPath,
      source.replace(
        "changeFreezeRequired: true",
        "changeFreezeRequired: false",
      ),
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("maintenance-window-policy contract") &&
          error.includes("must be equal to constant"),
      ),
    );
  });
});

test("rejects notification policies without rollback alerts", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "notification-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(
      policyPath,
      source.replaceAll("rollback-started", "deployment-blocked"),
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("notification-policy contract") &&
          error.includes("must contain at least 1 valid item"),
      ),
    );
  });
});

test("rejects observability policies without traces", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "observability-alert-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(policyPath, source.replace("type: traces", "type: logs"));

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("observability-alert-policy contract") &&
          error.includes("must contain at least 1 valid item"),
      ),
    );
  });
});

test("rejects performance budgets above release targets", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "performance-budget-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(policyPath, source.replace("target: 2500", "target: 3000"));

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("performance-budget-policy contract") &&
          error.includes("must be <= 2500"),
      ),
    );
  });
});

test("rejects pipeline stages without a report stage", async () => {
  await withFixture(async (fixtureRoot) => {
    const stagesPath = path.join(
      fixtureRoot,
      "examples",
      "pipeline-stages.yaml",
    );
    const source = await readFile(stagesPath, "utf8");
    await writeFile(stagesPath, source.replace("name: report", "name: smoke"));

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("pipeline-stages contract") &&
          error.includes("must contain at least 1 valid item"),
      ),
    );
  });
});

test("rejects post-release monitoring without automatic rollback", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "post-release-monitoring-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(
      policyPath,
      source.replace(
        "automaticRollbackRequired: true",
        "automaticRollbackRequired: false",
      ),
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("post-release-monitoring-policy contract") &&
          error.includes("must be equal to constant"),
      ),
    );
  });
});

test("rejects a release gate with a low pass rate", async () => {
  await withFixture(async (fixtureRoot) => {
    const gatePath = path.join(fixtureRoot, "examples", "quality-gate.yaml");
    const source = await readFile(gatePath, "utf8");
    await writeFile(
      gatePath,
      source.replace("minimumPassRate: 98", "minimumPassRate: 90"),
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("quality-gate contract") &&
          error.includes("must be >= 95"),
      ),
    );
  });
});

test("rejects release communication without rollback guidance", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "release-communication-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(
      policyPath,
      source.replace(
        "rollbackGuidanceRequired: true",
        "rollbackGuidanceRequired: false",
      ),
    );
    const result = await validateRepository(fixtureRoot);
    assert(
      result.errors.some(
        (error) =>
          error.includes("release-communication-policy contract") &&
          error.includes("must be equal to constant"),
      ),
    );
  });
});

test("rejects release decisions without a rollback approval", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "release-decision-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(
      policyPath,
      source.replace("rollbackApproved: true", "rollbackApproved: false"),
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("release-decision-policy contract") &&
          error.includes("must be equal to constant"),
      ),
    );
  });
});

test("rejects release risk assessments above the risk limit", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "release-risk-assessment-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(policyPath, source.replace("riskScore: 2", "riskScore: 4"));

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("release-risk-assessment-policy contract") &&
          error.includes("must be <= 3"),
      ),
    );
  });
});

test("rejects release freeze exceptions without two approvals", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "release-freeze-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(
      policyPath,
      source.replace("approvalCount: 2", "approvalCount: 1"),
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("release-freeze-policy contract") &&
          error.includes("must be >= 2"),
      ),
    );
  });
});

test("rejects security scans without secret scanning", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "security-scan-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(policyPath, source.replace("type: secret", "type: sast"));

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("security-scan-policy contract") &&
          error.includes("must contain at least 1 valid item"),
      ),
    );
  });
});

test("rejects service levels with slow p95 latency", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "service-level-objective-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(policyPath, source.replace("target: 500", "target: 750"));

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("service-level-objective-policy contract") &&
          error.includes("must be <= 500"),
      ),
    );
  });
});

test("rejects test data retention without masking", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "test-data-retention-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(
      policyPath,
      source.replace("maskingRequired: true", "maskingRequired: false"),
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("test-data-retention-policy contract") &&
          error.includes("must be equal to constant"),
      ),
    );
  });
});

test("rejects test reports retained for too long", async () => {
  await withFixture(async (fixtureRoot) => {
    const policyPath = path.join(
      fixtureRoot,
      "examples",
      "test-report-policy.yaml",
    );
    const source = await readFile(policyPath, "utf8");
    await writeFile(
      policyPath,
      source.replace("retentionDays: 14", "retentionDays: 45"),
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("test-report-policy contract") &&
          error.includes("must be <= 30"),
      ),
    );
  });
});

test("rejects a Kubernetes Job that violates its contract", async () => {
  await withFixture(async (fixtureRoot) => {
    const jobPath = path.join(fixtureRoot, "k8s", "smoke-test-job.yaml");
    const source = await readFile(jobPath, "utf8");
    await writeFile(
      jobPath,
      source.replace("restartPolicy: Never", "restartPolicy: Always"),
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("kubernetes-smoke-job contract") &&
          error.includes("must be equal to constant"),
      ),
    );
  });
});

test("rejects overlapping Kubernetes regression schedules", async () => {
  await withFixture(async (fixtureRoot) => {
    const cronJobPath = path.join(
      fixtureRoot,
      "k8s",
      "regression-cronjob.yaml",
    );
    const source = await readFile(cronJobPath, "utf8");
    await writeFile(
      cronJobPath,
      source.replace("concurrencyPolicy: Forbid", "concurrencyPolicy: Allow"),
    );

    const result = await validateRepository(fixtureRoot);

    assert(
      result.errors.some(
        (error) =>
          error.includes("kubernetes-regression-cronjob contract") &&
          error.includes("must be equal to constant"),
      ),
    );
  });
});
